import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FileSignature,
  Plus,
  Copy,
  Check,
  MessageCircle,
  Eye,
  Edit3,
  Trash2,
  Save,
  Loader2,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  ExternalLink,
  SlidersHorizontal,
  Sparkles,
  X,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  CreditCard,
  ShieldCheck,
  UserPlus,
  KeyRound,
} from 'lucide-react';
import {
  BrandProfile,
  CommunitySettings,
  ContractPeriodicity,
  ContractPlanKey,
  ContractRecord,
  ContractStatus,
  ContractTemplate,
  MemberRecord,
  PreRegistration,
  StandardContractPlanKey,
} from '../types';
import { BrandTheme, getBrandTheme } from '../utils/brandTheme';
import { api, ApiError } from '../services/apiClient';
import {
  buildWhatsAppUrl,
  formatDateTimeBR,
  isValidDateBR,
  maskCurrencyBRL,
  normalizeSearchText,
} from '../utils/brDate';
import {
  CONTRACT_PLAN_PRESETS,
  STANDARD_CONTRACT_PLAN_KEYS,
  syncExtraBrandClauseInText,
} from '../utils/contractPlans';
import { BrazilianDatePicker } from './BrazilianDatePicker';
import { ContractOfficialDocument } from './ContractOfficialDocument';

interface ContractsTabProps {
  theme: BrandTheme;
  settings: CommunitySettings;
  members: MemberRecord[];
  brands: BrandProfile[];
  preRegs: PreRegistration[];
  onMemberCreated?: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const PERIODICITY_OPTIONS: Array<{ value: ContractPeriodicity; label: string; defaultTag: string }> =
  [
    { value: 'mensal', label: 'Mensal', defaultTag: 'MENSAL (RENOVAÇÃO CONTÍNUA)' },
    { value: 'trimestral', label: 'Trimestral', defaultTag: 'TRIMESTRAL' },
    { value: 'semestral', label: 'Semestral', defaultTag: 'SEMESTRAL' },
    { value: 'anual', label: 'Anual', defaultTag: 'ANUAL' },
  ];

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
  const digits = String(raw || '').replace(/\D/g, '');
  const local = digits.startsWith('55') && digits.length >= 12 ? digits.slice(2) : digits;
  const trimmed = local.slice(0, 11);
  if (trimmed.length <= 2) return trimmed;
  if (trimmed.length <= 6) return `(${trimmed.slice(0, 2)}) ${trimmed.slice(2)}`;
  if (trimmed.length <= 10) {
    return `(${trimmed.slice(0, 2)}) ${trimmed.slice(2, 6)}-${trimmed.slice(6)}`;
  }
  return `(${trimmed.slice(0, 2)}) ${trimmed.slice(2, 7)}-${trimmed.slice(7)}`;
}

interface ContractFormState {
  id?: string;
  memberId: string;
  title: string;
  contractorName: string;
  contractorBrand: string;
  contractorDocument: string;
  contractorAddress: string;
  contractorContact: string;
  clientName: string;
  clientTradeName: string;
  clientCpfCnpj: string;
  clientBirthDate: string;
  clientEmail: string;
  clientWhatsapp: string;
  clientAddress: string;
  planKey: ContractPlanKey;
  includeExtraBrand: boolean;
  extraBrandCount: string;
  extraBrandMonthlyValueMasked: string;
  extraBrandNotes: string;
  serviceName: string;
  periodicity: ContractPeriodicity;
  periodicityLabel: string;
  monthlyValueMasked: string;
  setupFeeMasked: string;
  billingDay: string;
  firstDueDateBr: string;
  activationInstructions: string;
  clausesText: string;
  adminNotes: string;
  status: ContractStatus;
}

export const ContractsTab: React.FC<ContractsTabProps> = ({
  theme,
  settings,
  members,
  brands,
  preRegs,
  onMemberCreated,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'list' | 'template'>('list');
  const [loading, setLoading] = useState(true);
  const [template, setTemplate] = useState<ContractTemplate | null>(null);
  const [contracts, setContracts] = useState<ContractRecord[]>([]);

  // Template form
  const [tplTitle, setTplTitle] = useState('');
  const [tplContractorName, setTplContractorName] = useState('');
  const [tplContractorBrand, setTplContractorBrand] = useState('');
  const [tplContractorDoc, setTplContractorDoc] = useState('');
  const [tplContractorAddress, setTplContractorAddress] = useState('');
  const [tplContractorContact, setTplContractorContact] = useState('');
  const [tplServiceName, setTplServiceName] = useState('');
  const [tplPeriodicity, setTplPeriodicity] = useState<ContractPeriodicity>('mensal');
  const [tplPeriodicityLabel, setTplPeriodicityLabel] = useState('');
  const [tplMonthlyMasked, setTplMonthlyMasked] = useState('R$ 50,00');
  const [tplSetupMasked, setTplSetupMasked] = useState('R$ 0,00');
  const [tplBillingDay, setTplBillingDay] = useState('10');
  const [tplInstructions, setTplInstructions] = useState('');
  const [tplClauses, setTplClauses] = useState('');
  const [tplPlanClauses, setTplPlanClauses] = useState<Record<StandardContractPlanKey, string>>({
    comunidade: CONTRACT_PLAN_PRESETS.comunidade.clausesText,
    comunidade_associado: CONTRACT_PLAN_PRESETS.comunidade_associado.clausesText,
    somente_associado: CONTRACT_PLAN_PRESETS.somente_associado.clausesText,
  });
  const [tplClauseEditorTab, setTplClauseEditorTab] = useState<'geral' | StandardContractPlanKey>(
    'comunidade_associado'
  );
  const [savingTemplate, setSavingTemplate] = useState(false);

  // List filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | ContractStatus>('todos');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const [convertedModal, setConvertedModal] = useState<{
    member: MemberRecord;
    contract: ContractRecord;
    alreadyExisted: boolean;
  } | null>(null);

  // Create/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSigned, setEditingSigned] = useState(false);
  const [showCustomClauses, setShowCustomClauses] = useState(false);
  const [savingContract, setSavingContract] = useState(false);
  const [form, setForm] = useState<ContractFormState | null>(null);

  // Newly created link banner
  const [createdBannerContract, setCreatedBannerContract] = useState<ContractRecord | null>(null);

  // Official Copy Viewer Modal
  const [viewingContract, setViewingContract] = useState<ContractRecord | null>(null);

  const lightModalTheme = useMemo(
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

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const populateTemplateForm = useCallback((tpl: ContractTemplate) => {
    setTplTitle(tpl.title || '');
    setTplContractorName(tpl.contractorName || '');
    setTplContractorBrand(tpl.contractorBrand || '');
    setTplContractorDoc(tpl.contractorDocument || '');
    setTplContractorAddress(tpl.contractorAddress || '');
    setTplContractorContact(tpl.contractorContact || '');
    setTplServiceName(tpl.defaultServiceName || '');
    setTplPeriodicity(tpl.defaultPeriodicity || 'mensal');
    setTplPeriodicityLabel(tpl.defaultPeriodicityLabel || '');
    setTplMonthlyMasked(numberToMaskedBRL(tpl.defaultMonthlyValue ?? 50));
    setTplSetupMasked(numberToMaskedBRL(tpl.defaultSetupFee ?? 0));
    setTplBillingDay(String(tpl.defaultBillingDay ?? 10));
    setTplInstructions(tpl.activationInstructions || '');
    setTplClauses(tpl.clausesText || '');
    setTplPlanClauses({
      comunidade: tpl.planClauses?.comunidade || CONTRACT_PLAN_PRESETS.comunidade.clausesText,
      comunidade_associado:
        tpl.planClauses?.comunidade_associado ||
        CONTRACT_PLAN_PRESETS.comunidade_associado.clausesText,
      somente_associado:
        tpl.planClauses?.somente_associado || CONTRACT_PLAN_PRESETS.somente_associado.clausesText,
    });
  }, []);

  const loadContracts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.adminListContracts();
      const tpl = res.template as ContractTemplate;
      setTemplate(tpl);
      populateTemplateForm(tpl);
      setContracts((res.contracts || []) as ContractRecord[]);
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Erro ao carregar contratos do servidor.'
      );
    } finally {
      setLoading(false);
    }
  }, [onNotify, populateTemplateForm]);

  useEffect(() => {
    loadContracts();
  }, [loadContracts]);

  const counts = useMemo(() => {
    const total = contracts.length;
    const pending = contracts.filter((c) => c.status === 'aguardando_assinatura').length;
    const signed = contracts.filter((c) => c.status === 'assinado').length;
    const asaasReady = contracts.filter(
      (c) => c.status === 'assinado' && c.asaasSyncStatus !== 'sincronizado'
    ).length;
    return { total, pending, signed, asaasReady };
  }, [contracts]);

  const filteredContracts = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    return contracts.filter((c) => {
      if (statusFilter !== 'todos' && c.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = normalizeSearchText(
        `${c.clientName} ${c.clientTradeName} ${c.clientCpfCnpj} ${c.clientEmail} ${c.clientWhatsapp} ${c.serviceName} ${c.slug}`
      );
      return haystack.includes(q);
    });
  }, [contracts, searchQuery, statusFilter]);

  const getContractLink = (slug: string) => `${origin}/contrato/${slug}`;

  const copyContractLink = async (contract: ContractRecord) => {
    const url = getContractLink(contract.slug);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(contract.id);
      onNotify('success', 'Link único do contrato copiado!');
      setTimeout(() => setCopiedId((prev) => (prev === contract.id ? null : prev)), 2200);
    } catch {
      onNotify('error', 'Não foi possível copiar automaticamente. Copie o link manualmente.');
    }
  };

  const buildContractWhatsAppLink = (contract: ContractRecord): string => {
    const url = getContractLink(contract.slug);
    const firstName = (contract.clientName || '').trim().split(' ')[0] || 'olá';
    const msg =
      contract.status === 'assinado'
        ? `Olá, ${firstName}! Segue o link da sua cópia oficial assinada do contrato da ${settings.brandName || 'Damas em movimento'}:\n\n${url}`
        : `Olá, ${firstName}! Segue o seu link exclusivo para preencher os dados e assinar eletronicamente o contrato da ${settings.brandName || 'Damas em movimento'}:\n\n${url}\n\nQualquer dúvida, estou por aqui!`;
    if (contract.clientWhatsapp && contract.clientWhatsapp.replace(/\D/g, '').length >= 10) {
      return buildWhatsAppUrl(contract.clientWhatsapp, msg);
    }
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  const buildMemberWelcomeWhatsAppLink = (
    member: MemberRecord,
    contract?: ContractRecord
  ): string => {
    const brandTitle = settings.brandName || 'Damas em movimento';
    const firstName = (member.name || contract?.clientName || '').trim().split(' ')[0] || 'amiga';
    const clubeUrl = `${origin}/clube`;
    const benefitsUrl = `${origin}/beneficiosassociadosdamas`;
    const isOnlyAssociado = contract?.planKey === 'somente_associado';

    const msg = isOnlyAssociado
      ? `Olá, ${firstName}! Seja muito bem-vinda ao Projeto Associado ${brandTitle}!\n\nSeu contrato e pagamento foram confirmados.\n\nAcesse o catálogo exclusivo de benefícios e descontos dos nossos parceiros pelo link:\n${benefitsUrl}\n\nSeu código de identificação:\n• WhatsApp: ${member.whatsapp}\n• Código: ${member.accessCode}\n\nQualquer dúvida, estou por aqui!`
      : `Olá, ${firstName}! Seja muito bem-vinda à comunidade ${brandTitle}!\n\nSeu contrato e pagamento foram confirmados e seu acesso oficial ao Clube das Membras já está liberado.\n\nAcesse em: ${clubeUrl}\n• Seu WhatsApp: ${member.whatsapp}\n• Seu código de acesso: ${member.accessCode}\n\nVocê também já pode consultar seus benefícios exclusivos de Associado aqui:\n${benefitsUrl}\n\nQualquer dúvida, estou por aqui!`;

    const phone = member.whatsapp || contract?.clientWhatsapp || '';
    if (phone.replace(/\D/g, '').length >= 10) {
      return buildWhatsAppUrl(phone, msg);
    }
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  };

  const handleConvertContractToMember = async (c: ContractRecord) => {
    if (convertingId) return;
    setConvertingId(c.id);
    try {
      const res = await api.adminConvertContractToMember(c.id);
      const updatedContract = res.contract as ContractRecord;
      const createdMember = res.member as MemberRecord;
      setContracts((prev) => prev.map((item) => (item.id === updatedContract.id ? updatedContract : item)));
      setConvertedModal({
        member: createdMember,
        contract: updatedContract,
        alreadyExisted: Boolean(res.alreadyExisted),
      });
      onMemberCreated?.();
      onNotify(
        'success',
        res.alreadyExisted
          ? `Contrato vinculado ao cadastro existente! Código de acesso: ${createdMember.accessCode}`
          : `Cadastro criado e código ${createdMember.accessCode} gerado com sucesso!`
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Não foi possível gerar o código de acesso.'
      );
    } finally {
      setConvertingId(null);
    }
  };

  const resolveClausesForPlan = useCallback(
    (planKey: ContractPlanKey, tpl: ContractTemplate | null): string => {
      if (planKey === 'personalizado') {
        return tpl?.clausesText || CONTRACT_PLAN_PRESETS.comunidade_associado.clausesText;
      }
      return tpl?.planClauses?.[planKey] || CONTRACT_PLAN_PRESETS[planKey].clausesText;
    },
    []
  );

  const openCreateModal = () => {
    if (!template) return;
    const initialPlan: ContractPlanKey = 'comunidade_associado';
    const preset = CONTRACT_PLAN_PRESETS[initialPlan];
    const baseClauses = resolveClausesForPlan(initialPlan, template);
    setEditingSigned(false);
    setShowCustomClauses(false);
    setForm({
      memberId: '',
      title: template.title,
      contractorName: template.contractorName,
      contractorBrand: template.contractorBrand,
      contractorDocument: template.contractorDocument,
      contractorAddress: template.contractorAddress,
      contractorContact: template.contractorContact,
      clientName: '',
      clientTradeName: '',
      clientCpfCnpj: '',
      clientBirthDate: '',
      clientEmail: '',
      clientWhatsapp: '',
      clientAddress: '',
      planKey: initialPlan,
      includeExtraBrand: false,
      extraBrandCount: '1',
      extraBrandMonthlyValueMasked: 'R$ 0,00',
      extraBrandNotes: '',
      serviceName: preset.serviceName,
      periodicity: preset.periodicity,
      periodicityLabel: preset.periodicityLabel,
      monthlyValueMasked: numberToMaskedBRL(preset.monthlyValue),
      setupFeeMasked: numberToMaskedBRL(template.defaultSetupFee ?? preset.setupFee),
      billingDay: String(template.defaultBillingDay || 10),
      firstDueDateBr: '',
      activationInstructions: preset.activationInstructions || template.activationInstructions,
      clausesText: baseClauses,
      adminNotes: '',
      status: 'aguardando_assinatura',
    });
    setModalOpen(true);
  };

  const openEditModal = (c: ContractRecord) => {
    setEditingSigned(c.status === 'assinado');
    setShowCustomClauses(false);
    setForm({
      id: c.id,
      memberId: c.memberId || '',
      title: c.title,
      contractorName: c.contractorName,
      contractorBrand: c.contractorBrand,
      contractorDocument: c.contractorDocument,
      contractorAddress: c.contractorAddress,
      contractorContact: c.contractorContact,
      clientName: c.clientName,
      clientTradeName: c.clientTradeName,
      clientCpfCnpj: c.clientCpfCnpj,
      clientBirthDate: c.clientBirthDate,
      clientEmail: c.clientEmail,
      clientWhatsapp: c.clientWhatsapp ? maskPhoneInput(c.clientWhatsapp) : '',
      clientAddress: c.clientAddress,
      planKey: c.planKey || 'personalizado',
      includeExtraBrand: Boolean(c.includeExtraBrand),
      extraBrandCount: String(c.extraBrandCount || 1),
      extraBrandMonthlyValueMasked: numberToMaskedBRL(c.extraBrandMonthlyValue ?? 0),
      extraBrandNotes: c.extraBrandNotes || '',
      serviceName: c.serviceName,
      periodicity: c.periodicity,
      periodicityLabel: c.periodicityLabel,
      monthlyValueMasked: numberToMaskedBRL(c.monthlyValue),
      setupFeeMasked: numberToMaskedBRL(c.setupFee),
      billingDay: String(c.billingDay || 10),
      firstDueDateBr: c.firstDueDateBr || '',
      activationInstructions: c.activationInstructions,
      clausesText: c.clausesText,
      adminNotes: c.adminNotes || '',
      status: c.status,
    });
    setModalOpen(true);
  };

  const handleSelectContractPlan = (nextPlan: ContractPlanKey) => {
    if (!form) return;
    const preset = CONTRACT_PLAN_PRESETS[nextPlan];
    const extraCountNum = Math.max(1, Number(form.extraBrandCount) || 1);
    const extraValNum = parseMaskedBRL(form.extraBrandMonthlyValueMasked);

    if (nextPlan === 'personalizado') {
      const baseClauses = resolveClausesForPlan('personalizado', template);
      setForm({
        ...form,
        planKey: 'personalizado',
        clausesText: syncExtraBrandClauseInText(
          baseClauses,
          form.includeExtraBrand,
          extraCountNum,
          extraValNum,
          form.extraBrandNotes
        ),
      });
      return;
    }

    const planClauses = resolveClausesForPlan(nextPlan, template);
    setForm({
      ...form,
      planKey: nextPlan,
      serviceName: preset.serviceName,
      periodicity: preset.periodicity,
      periodicityLabel: preset.periodicityLabel,
      monthlyValueMasked: numberToMaskedBRL(preset.monthlyValue),
      activationInstructions: preset.activationInstructions,
      clausesText: syncExtraBrandClauseInText(
        planClauses,
        form.includeExtraBrand,
        extraCountNum,
        extraValNum,
        form.extraBrandNotes
      ),
    });
  };

  const handleUpdateExtraBrandOption = (
    nextInclude: boolean,
    nextCountStr?: string,
    nextValMasked?: string,
    nextNotes?: string
  ) => {
    if (!form) return;
    const countStr = nextCountStr !== undefined ? nextCountStr : form.extraBrandCount;
    const valMasked =
      nextValMasked !== undefined ? nextValMasked : form.extraBrandMonthlyValueMasked;
    const notes = nextNotes !== undefined ? nextNotes : form.extraBrandNotes;
    const countNum = Math.max(1, Math.min(10, Number(countStr) || 1));
    const valNum = parseMaskedBRL(valMasked);

    setForm({
      ...form,
      includeExtraBrand: nextInclude,
      extraBrandCount: countStr,
      extraBrandMonthlyValueMasked: valMasked,
      extraBrandNotes: notes,
      clausesText: syncExtraBrandClauseInText(
        form.clausesText,
        nextInclude,
        countNum,
        valNum,
        notes
      ),
    });
  };

  const handleQuickFillFromMember = (memberId: string) => {
    if (!form) return;
    if (!memberId) {
      setForm({ ...form, memberId: '' });
      return;
    }
    const m = members.find((x) => x.id === memberId);
    if (!m) return;
    const brand = brands.find((b) => b.memberId === m.id || b.id === m.brandId);
    setForm({
      ...form,
      memberId: m.id,
      clientName: m.name || form.clientName,
      clientTradeName: brand?.brandName || m.brandName || form.clientTradeName,
      clientEmail: m.email || form.clientEmail,
      clientWhatsapp: m.whatsapp ? maskPhoneInput(m.whatsapp) : form.clientWhatsapp,
    });
  };

  const handleQuickFillFromPreReg = (preRegId: string) => {
    if (!form || !preRegId) return;
    const pr = preRegs.find((x) => x.id === preRegId);
    if (!pr) return;
    setForm({
      ...form,
      clientName: pr.name || form.clientName,
      clientTradeName: pr.brandName || form.clientTradeName,
      clientWhatsapp: pr.whatsapp ? maskPhoneInput(pr.whatsapp) : form.clientWhatsapp,
      clientAddress: pr.city ? pr.city : form.clientAddress,
    });
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTemplate(true);
    try {
      const payload = {
        title: tplTitle.trim(),
        contractorName: tplContractorName.trim(),
        contractorBrand: tplContractorBrand.trim(),
        contractorDocument: tplContractorDoc.trim(),
        contractorAddress: tplContractorAddress.trim(),
        contractorContact: tplContractorContact.trim(),
        defaultServiceName: tplServiceName.trim(),
        defaultPeriodicity: tplPeriodicity,
        defaultPeriodicityLabel: tplPeriodicityLabel.trim(),
        defaultMonthlyValue: parseMaskedBRL(tplMonthlyMasked),
        defaultSetupFee: parseMaskedBRL(tplSetupMasked),
        defaultBillingDay: Math.min(28, Math.max(1, Number(tplBillingDay) || 10)),
        activationInstructions: tplInstructions.trim(),
        clausesText: tplClauses.trim(),
        planClauses: {
          comunidade: tplPlanClauses.comunidade.trim(),
          comunidade_associado: tplPlanClauses.comunidade_associado.trim(),
          somente_associado: tplPlanClauses.somente_associado.trim(),
        },
      };
      const res = await api.adminSaveContractTemplate(payload);
      setTemplate(res.template as ContractTemplate);
      populateTemplateForm(res.template as ContractTemplate);
      onNotify(
        'success',
        'Modelo padrão e cláusulas salvos! Os próximos contratos já usarão este texto.'
      );
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Erro ao salvar modelo padrão.');
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleSaveContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;

    if (!editingSigned && form.clientName.trim().length < 2) {
      onNotify('error', 'Informe o nome do cliente / contratante.');
      return;
    }
    if (!editingSigned && form.clientBirthDate.trim() && !isValidDateBR(form.clientBirthDate)) {
      onNotify('error', 'Data de nascimento inválida. Use DD/MM/AAAA.');
      return;
    }
    if (!editingSigned && form.firstDueDateBr.trim() && !isValidDateBR(form.firstDueDateBr)) {
      onNotify('error', 'Data do 1º vencimento inválida. Use DD/MM/AAAA.');
      return;
    }

    setSavingContract(true);
    try {
      if (form.id) {
        const payload: Record<string, unknown> = editingSigned
          ? {
              adminNotes: form.adminNotes.trim(),
              memberId: form.memberId || '',
              status: form.status === 'cancelado' ? 'cancelado' : 'assinado',
            }
          : {
              memberId: form.memberId || '',
              title: form.title.trim(),
              contractorName: form.contractorName.trim(),
              contractorBrand: form.contractorBrand.trim(),
              contractorDocument: form.contractorDocument.trim(),
              contractorAddress: form.contractorAddress.trim(),
              contractorContact: form.contractorContact.trim(),
              clientName: form.clientName.trim(),
              clientTradeName: form.clientTradeName.trim(),
              clientCpfCnpj: form.clientCpfCnpj.trim(),
              clientBirthDate: form.clientBirthDate.trim(),
              clientEmail: form.clientEmail.trim(),
              clientWhatsapp: form.clientWhatsapp.trim(),
              clientAddress: form.clientAddress.trim(),
              planKey: form.planKey,
              includeExtraBrand: form.includeExtraBrand,
              extraBrandCount: form.includeExtraBrand
                ? Math.min(10, Math.max(1, Number(form.extraBrandCount) || 1))
                : 0,
              extraBrandMonthlyValue: form.includeExtraBrand
                ? parseMaskedBRL(form.extraBrandMonthlyValueMasked)
                : 0,
              extraBrandNotes: form.includeExtraBrand ? form.extraBrandNotes.trim() : '',
              serviceName: form.serviceName.trim(),
              periodicity: form.periodicity,
              periodicityLabel: form.periodicityLabel.trim(),
              monthlyValue: parseMaskedBRL(form.monthlyValueMasked),
              setupFee: parseMaskedBRL(form.setupFeeMasked),
              billingDay: Math.min(28, Math.max(1, Number(form.billingDay) || 10)),
              firstDueDateBr: form.firstDueDateBr.trim(),
              activationInstructions: form.activationInstructions.trim(),
              clausesText: form.clausesText.trim(),
              adminNotes: form.adminNotes.trim(),
              status: form.status,
            };

        const res = await api.adminUpdateContract(form.id, payload);
        const updated = res.contract as ContractRecord;
        setContracts((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        onNotify('success', 'Contrato atualizado com sucesso!');
        setModalOpen(false);
        setForm(null);
      } else {
        const payload = {
          memberId: form.memberId || '',
          title: form.title.trim(),
          contractorName: form.contractorName.trim(),
          contractorBrand: form.contractorBrand.trim(),
          contractorDocument: form.contractorDocument.trim(),
          contractorAddress: form.contractorAddress.trim(),
          contractorContact: form.contractorContact.trim(),
          clientName: form.clientName.trim(),
          clientTradeName: form.clientTradeName.trim(),
          clientCpfCnpj: form.clientCpfCnpj.trim(),
          clientBirthDate: form.clientBirthDate.trim(),
          clientEmail: form.clientEmail.trim(),
          clientWhatsapp: form.clientWhatsapp.trim(),
          clientAddress: form.clientAddress.trim(),
          planKey: form.planKey,
          includeExtraBrand: form.includeExtraBrand,
          extraBrandCount: form.includeExtraBrand
            ? Math.min(10, Math.max(1, Number(form.extraBrandCount) || 1))
            : 0,
          extraBrandMonthlyValue: form.includeExtraBrand
            ? parseMaskedBRL(form.extraBrandMonthlyValueMasked)
            : 0,
          extraBrandNotes: form.includeExtraBrand ? form.extraBrandNotes.trim() : '',
          serviceName: form.serviceName.trim(),
          periodicity: form.periodicity,
          periodicityLabel: form.periodicityLabel.trim(),
          monthlyValue: parseMaskedBRL(form.monthlyValueMasked),
          setupFee: parseMaskedBRL(form.setupFeeMasked),
          billingDay: Math.min(28, Math.max(1, Number(form.billingDay) || 10)),
          firstDueDateBr: form.firstDueDateBr.trim(),
          activationInstructions: form.activationInstructions.trim(),
          clausesText: form.clausesText.trim(),
          adminNotes: form.adminNotes.trim(),
        };

        const res = await api.adminCreateContract(payload);
        const created = res.contract as ContractRecord;
        setContracts((prev) => [created, ...prev]);
        setCreatedBannerContract(created);
        onNotify('success', 'Contrato criado e link único gerado com sucesso!');
        setModalOpen(false);
        setForm(null);
      }
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Erro ao salvar contrato.');
    } finally {
      setSavingContract(false);
    }
  };

  const handleDeleteContract = async (contractId: string) => {
    setDeletingId(contractId);
    try {
      await api.adminDeleteContract(contractId);
      setContracts((prev) => prev.filter((c) => c.id !== contractId));
      setConfirmDeleteId(null);
      if (createdBannerContract?.id === contractId) setCreatedBannerContract(null);
      onNotify('success', 'Contrato removido com sucesso.');
    } catch (err) {
      onNotify('error', err instanceof ApiError ? err.message : 'Erro ao remover contrato.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="glass rounded-2xl p-4 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider opacity-70">
            Total de Contratos
          </p>
          <p className="text-3xl font-serif font-bold">{counts.total}</p>
        </div>

        <div className="glass rounded-2xl p-4 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider opacity-70">
            Aguardando Assinatura
          </p>
          <p className="text-3xl font-serif font-bold text-amber-400">{counts.pending}</p>
        </div>

        <div className="glass rounded-2xl p-4 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider opacity-70">
            Assinados (Recebidos)
          </p>
          <p className="text-3xl font-serif font-bold text-emerald-400">{counts.signed}</p>
        </div>

        <div className="glass rounded-2xl p-4 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider opacity-70">
            Prontos p/ Asaas (Fase 2)
          </p>
          <p className="text-3xl font-serif font-bold" style={{ color: '#25D366' }}>
            {counts.asaasReady}
          </p>
        </div>
      </div>

      {/* Sub-navigation + Primary Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setSubTab('list')}
            className="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer border transition-all"
            style={
              subTab === 'list'
                ? {
                    backgroundColor: theme.buttonBg,
                    color: theme.buttonContrast,
                    borderColor: theme.buttonBg,
                  }
                : { borderColor: theme.primaryBorder, color: theme.text }
            }
          >
            <FileSignature size={15} />
            <span>Contratos Gerados ({contracts.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('template')}
            className="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer border transition-all"
            style={
              subTab === 'template'
                ? {
                    backgroundColor: theme.buttonBg,
                    color: theme.buttonContrast,
                    borderColor: theme.buttonBg,
                  }
                : { borderColor: theme.primaryBorder, color: theme.text }
            }
          >
            <SlidersHorizontal size={15} />
            <span>Modelo Padrão & Cláusulas</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadContracts}
            disabled={loading}
            className="px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            style={{ borderColor: theme.primaryBorder, color: theme.text }}
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Recarregar</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            disabled={!template}
            className="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
            style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
          >
            <Plus size={16} />
            <span>Novo Contrato</span>
          </button>
        </div>
      </div>

      {/* Newly Generated Link Quick-Share Banner */}
      {createdBannerContract && (
        <div className="glass rounded-2xl p-4 sm:p-5 border-2 space-y-3" style={{ borderColor: '#25D366' }}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'rgba(37, 211, 102, 0.18)', color: '#25D366' }}
              >
                <Sparkles size={18} />
              </div>
              <div>
                <p className="text-sm font-bold">
                  Link único gerado para {createdBannerContract.clientName}!
                </p>
                <p className="text-xs opacity-75 mt-0.5">
                  Envie este link para a cliente preencher os dados restantes e assinar
                  eletronicamente. Assim que ela assinar, a cópia oficial aparece automaticamente
                  aqui.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCreatedBannerContract(null)}
              className="p-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Fechar aviso"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              readOnly
              value={getContractLink(createdBannerContract.slug)}
              className="flex-1 px-3 py-2 rounded-xl border text-xs font-mono outline-none"
            />
            <button
              type="button"
              onClick={() => copyContractLink(createdBannerContract)}
              className="px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer border"
              style={{ borderColor: theme.primaryBorder }}
            >
              {copiedId === createdBannerContract.id ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedId === createdBannerContract.id ? 'Copiado!' : 'Copiar Link'}</span>
            </button>
            <a
              href={buildContractWhatsAppLink(createdBannerContract)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
            >
              <MessageCircle size={14} />
              <span>Enviar no WhatsApp</span>
            </a>
          </div>
        </div>
      )}

      {/* ==================== SUB-TAB 1: CONTRATOS GERADOS ==================== */}
      {subTab === 'list' && (
        <div className="space-y-4">
          {/* Asaas Phase 2 readiness info bar */}
          <div className="glass rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <CreditCard size={18} className="shrink-0 mt-0.5" style={{ color: '#25D366' }} />
              <div className="text-xs leading-relaxed opacity-85">
                <strong className="opacity-100">Preparado para Assinaturas / Asaas (Fase 2):</strong>{' '}
                Cada contrato assinado já salva CPF/CNPJ, e-mail, WhatsApp, valor da mensalidade,
                setup e dia de vencimento no formato exato exigido para criar a cobrança automática
                quando você ativar o Asaas.
              </div>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="glass rounded-2xl p-3.5 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none z-10"
              />
              <input
                type="search"
                name="contracts_filter_query"
                autoComplete="off"
                spellCheck={false}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nome, marca, CPF/CNPJ, e-mail ou serviço..."
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-500 text-xs outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'aguardando_assinatura', label: 'Aguardando' },
                  { id: 'assinado', label: 'Assinados' },
                  { id: 'cancelado', label: 'Cancelados' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatusFilter(opt.id)}
                  className="px-3 py-2 rounded-xl text-xs font-bold cursor-pointer border transition-all"
                  style={
                    statusFilter === opt.id
                      ? {
                          backgroundColor: theme.buttonBg,
                          color: theme.buttonContrast,
                          borderColor: theme.buttonBg,
                        }
                      : { borderColor: theme.primaryBorder }
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Contract List */}
          {loading ? (
            <div className="glass rounded-2xl p-10 flex items-center justify-center gap-2 text-sm opacity-75">
              <Loader2 size={18} className="animate-spin" />
              <span>Carregando contratos...</span>
            </div>
          ) : filteredContracts.length === 0 ? (
            <div className="glass rounded-2xl p-10 text-center space-y-3">
              <FileSignature size={34} className="mx-auto opacity-40" />
              <p className="text-sm font-bold">
                {contracts.length === 0
                  ? 'Nenhum contrato criado ainda'
                  : 'Nenhum contrato encontrado com esse filtro'}
              </p>
              <p className="text-xs opacity-70 max-w-md mx-auto">
                {contracts.length === 0
                  ? 'Revise o Modelo Padrão & Cláusulas quando quiser e clique em "Novo Contrato" para gerar o link exclusivo do seu primeiro cliente.'
                  : 'Tente limpar a busca ou trocar o filtro de status.'}
              </p>
              {contracts.length === 0 && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                  style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                >
                  <Plus size={15} />
                  <span>Criar Primeiro Contrato</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredContracts.map((c) => {
                const isSigned = c.status === 'assinado';
                const isCanceled = c.status === 'cancelado';
                const contractUrl = getContractLink(c.slug);
                const matchedMember = c.memberId
                  ? members.find((m) => m.id === c.memberId) || null
                  : null;
                const canGenerateMember =
                  !matchedMember &&
                  !isCanceled &&
                  Boolean(c.clientName?.trim()) &&
                  (c.clientWhatsapp || '').replace(/\D/g, '').length >= 10;

                return (
                  <div
                    key={c.id}
                    className="glass rounded-2xl p-4 sm:p-5 space-y-3.5 transition-all"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-serif font-bold truncate">
                            {c.clientName || 'Aguardando preenchimento pela cliente'}
                          </h3>
                          {c.clientTradeName && (
                            <span className="text-xs opacity-70 font-medium">
                              · {c.clientTradeName}
                            </span>
                          )}

                          {c.origin === 'sales_page' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                              <Sparkles size={10} />
                              Página de Vendas
                            </span>
                          )}

                          {isSigned && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                              <CheckCircle2 size={12} />
                              Assinado
                            </span>
                          )}
                          {!isSigned && !isCanceled && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                              <Clock size={12} />
                              Aguardando assinatura
                            </span>
                          )}
                          {isCanceled && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-500/20 text-red-300 border border-red-400/30">
                              <XCircle size={12} />
                              Cancelado
                            </span>
                          )}

                          {matchedMember && (
                            <a
                              href={buildMemberWelcomeWhatsAppLink(matchedMember, c)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Clique para abrir o WhatsApp com mensagem de boas-vindas e este código"
                              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#25D366] text-[#072012] hover:opacity-90 transition-opacity"
                            >
                              <KeyRound size={11} />
                              <span className="font-mono tracking-wider">
                                {matchedMember.accessCode}
                              </span>
                              <span>· Enviar Boas-Vindas</span>
                            </a>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs opacity-80">
                          <span>
                            <strong>Plano:</strong> {c.serviceName}
                          </span>
                          {c.includeExtraBrand && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-700 border border-emerald-500/30">
                              +{c.extraBrandCount || 1}{' '}
                              {(c.extraBrandCount || 1) === 1 ? 'marca adicional' : 'marcas adicionais'}
                            </span>
                          )}
                          <span>
                            <strong>Mensalidade:</strong> {formatBRL(c.monthlyValue)}
                          </span>
                          {c.setupFee > 0 && (
                            <span>
                              <strong>Setup:</strong> {formatBRL(c.setupFee)}
                            </span>
                          )}
                          <span>
                            <strong>Venc.:</strong> Dia {c.billingDay}
                          </span>
                          {c.clientCpfCnpj && (
                            <span className="font-mono">
                              <strong>Doc.:</strong> {c.clientCpfCnpj}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] opacity-65">
                          <span>Criado em {formatDateTimeBR(c.createdAt)}</span>
                          {isSigned && c.signatureReceipt && (
                            <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                              <ShieldCheck size={12} />
                              Assinado em {c.signatureReceipt.signedAtBr} ·{' '}
                              {c.signatureReceipt.hash}
                            </span>
                          )}
                        </div>

                        {c.adminNotes && (
                          <p className="text-[11px] opacity-75 italic">
                            Obs. interna: {c.adminNotes}
                          </p>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {canGenerateMember && (
                          <button
                            type="button"
                            disabled={convertingId === c.id}
                            onClick={() => handleConvertContractToMember(c)}
                            className="px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-60"
                            style={{ backgroundColor: '#25D366', color: '#072012' }}
                            title="Cadastra a cliente automaticamente e gera o código de 6 dígitos para envio no WhatsApp"
                          >
                            {convertingId === c.id ? (
                              <Loader2 size={14} className="animate-spin" />
                            ) : (
                              <UserPlus size={14} />
                            )}
                            <span>Gerar Código de Acesso</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setViewingContract(c)}
                          className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border"
                          style={
                            isSigned
                              ? {
                                  backgroundColor: theme.buttonBg,
                                  color: theme.buttonContrast,
                                  borderColor: theme.buttonBg,
                                }
                              : { borderColor: theme.primaryBorder }
                          }
                        >
                          <Eye size={14} />
                          <span>{isSigned ? 'Ver Cópia Assinada / PDF' : 'Visualizar'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => copyContractLink(c)}
                          className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border"
                          style={{ borderColor: theme.primaryBorder }}
                          title={contractUrl}
                        >
                          {copiedId === c.id ? <Check size={14} /> : <Copy size={14} />}
                          <span>{copiedId === c.id ? 'Copiado' : 'Copiar Link'}</span>
                        </button>

                        <a
                          href={buildContractWhatsAppLink(c)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                        >
                          <MessageCircle size={14} />
                          <span>WhatsApp</span>
                        </a>

                        <a
                          href={contractUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-xl border opacity-80 hover:opacity-100 cursor-pointer"
                          style={{ borderColor: theme.primaryBorder }}
                          title="Abrir link público em nova aba"
                        >
                          <ExternalLink size={14} />
                        </a>

                        <button
                          type="button"
                          onClick={() => openEditModal(c)}
                          className="p-2 rounded-xl border opacity-80 hover:opacity-100 cursor-pointer"
                          style={{ borderColor: theme.primaryBorder }}
                          title={isSigned ? 'Editar observação interna / cancelar' : 'Editar contrato'}
                        >
                          <Edit3 size={14} />
                        </button>

                        {confirmDeleteId === c.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === c.id}
                              onClick={() => handleDeleteContract(c.id)}
                              className="px-2.5 py-2 rounded-xl text-[11px] font-bold bg-red-600 text-white cursor-pointer"
                            >
                              {deletingId === c.id ? '...' : 'Confirmar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-2 rounded-xl text-[11px] border cursor-pointer"
                              style={{ borderColor: theme.primaryBorder }}
                            >
                              Não
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(c.id)}
                            className="p-2 rounded-xl border text-red-400 hover:bg-red-500/10 cursor-pointer"
                            style={{ borderColor: theme.primaryBorder }}
                            title="Excluir contrato"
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
      )}

      {/* ==================== SUB-TAB 2: MODELO PADRÃO & CLÁUSULAS ==================== */}
      {subTab === 'template' && (
        <form onSubmit={handleSaveTemplate} className="space-y-5">
          <div className="glass rounded-3xl p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="text-lg font-serif font-bold">
                Modelo Padrão de Contrato & Cláusulas Editáveis
              </h3>
              <p className="text-xs opacity-75 mt-1">
                Edite os dados da contratada, valores padrão, instruções e cláusulas sempre que
                precisar. As alterações valem para os novos contratos criados — contratos já
                assinados permanecem intactos com o texto da data da assinatura.
              </p>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold">Título Oficial do Contrato *</label>
              <input
                type="text"
                required
                value={tplTitle}
                onChange={(e) => setTplTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
              />
            </div>

            <div className="pt-2 border-t space-y-3" style={{ borderColor: theme.primaryBorder }}>
              <p className="text-xs font-bold uppercase tracking-wider opacity-75">
                01. Dados da Contratada (Sua Empresa / Comunidade)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="block text-xs font-bold">Nome (Responsável) *</label>
                  <input
                    type="text"
                    required
                    value={tplContractorName}
                    onChange={(e) => setTplContractorName(e.target.value)}
                    placeholder="Ex.: Gestão Damas em movimento"
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold">Marca / Fantasia *</label>
                  <input
                    type="text"
                    required
                    value={tplContractorBrand}
                    onChange={(e) => setTplContractorBrand(e.target.value)}
                    placeholder="Ex.: DAMAS EM MOVIMENTO"
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold">CNPJ / CPF (opcional)</label>
                  <input
                    type="text"
                    value={tplContractorDoc}
                    onChange={(e) => setTplContractorDoc(e.target.value)}
                    placeholder="00.000.000/0001-00"
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold">Contato Oficial (WhatsApp/E-mail)</label>
                  <input
                    type="text"
                    value={tplContractorContact}
                    onChange={(e) => setTplContractorContact(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label className="block text-xs font-bold">Sede / Endereço</label>
                  <input
                    type="text"
                    value={tplContractorAddress}
                    onChange={(e) => setTplContractorAddress(e.target.value)}
                    placeholder="Ex.: Cabreúva, SP - Brasil"
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 border-t space-y-3" style={{ borderColor: theme.primaryBorder }}>
              <p className="text-xs font-bold uppercase tracking-wider opacity-75">
                03. Plano e Valores Padrão (Podem ser ajustados por cliente)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2 lg:col-span-1 space-y-1">
                  <label className="block text-xs font-bold">Serviço / Plano Padrão</label>
                  <input
                    type="text"
                    value={tplServiceName}
                    onChange={(e) => setTplServiceName(e.target.value)}
                    placeholder="Ex.: Plano Comunidade Damas em movimento"
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold">Periodicidade</label>
                  <select
                    value={tplPeriodicity}
                    onChange={(e) => {
                      const val = e.target.value as ContractPeriodicity;
                      setTplPeriodicity(val);
                      const found = PERIODICITY_OPTIONS.find((o) => o.value === val);
                      if (found) setTplPeriodicityLabel(found.defaultTag);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  >
                    {PERIODICITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold">Texto da Periodicidade no PDF</label>
                  <input
                    type="text"
                    value={tplPeriodicityLabel}
                    onChange={(e) => setTplPeriodicityLabel(e.target.value)}
                    placeholder="Ex.: MENSAL (CONTRATO ANUAL)"
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold">Valor Mensalidade / Parcela</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={tplMonthlyMasked}
                    onChange={(e) => setTplMonthlyMasked(maskCurrencyBRL(e.target.value) || 'R$ 0,00')}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono font-bold outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold">Taxa Setup / Adesão</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={tplSetupMasked}
                    onChange={(e) => setTplSetupMasked(maskCurrencyBRL(e.target.value) || 'R$ 0,00')}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono font-bold outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold">Dia Padrão de Vencimento (1 a 28)</label>
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={tplBillingDay}
                    onChange={(e) => setTplBillingDay(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 border-t space-y-2" style={{ borderColor: theme.primaryBorder }}>
              <label className="block text-xs font-bold">
                Instruções para Ativação do Serviço (bloco destacado no contrato)
              </label>
              <textarea
                rows={4}
                value={tplInstructions}
                onChange={(e) => setTplInstructions(e.target.value)}
                placeholder="Ex.: A ativação do perfil e acesso ao Clube das Membras ocorre após a assinatura e confirmação da primeira parcela..."
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed outline-none"
              />
            </div>

            <div className="pt-2 border-t space-y-3" style={{ borderColor: theme.primaryBorder }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-bold">
                  Cláusulas Contratuais por Plano *
                </label>
                <span className="text-[11px] opacity-65">
                  Cada plano da página de vendas já tem regras próprias (anual vs. recorrente). Edite livremente se quiser.
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    {
                      id: 'comunidade_associado',
                      label: 'Comunidade + Benefícios de Associado (Anual)',
                    },
                    { id: 'somente_associado', label: 'Associado (Recorrente)' },
                    { id: 'geral', label: 'Modelo Geral / Personalizado' },
                  ] as const
                ).map((tab) => {
                  const active = tplClauseEditorTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setTplClauseEditorTab(tab.id)}
                      className="px-3 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer transition-all"
                      style={
                        active
                          ? {
                              backgroundColor: theme.buttonBg,
                              color: theme.buttonContrast,
                              borderColor: theme.buttonBg,
                            }
                          : { borderColor: theme.primaryBorder }
                      }
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <textarea
                rows={14}
                required
                value={
                  tplClauseEditorTab === 'geral'
                    ? tplClauses
                    : tplPlanClauses[tplClauseEditorTab]
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (tplClauseEditorTab === 'geral') {
                    setTplClauses(val);
                  } else {
                    setTplPlanClauses((prev) => ({ ...prev, [tplClauseEditorTab]: val }));
                  }
                }}
                className="w-full px-3.5 py-3 rounded-xl border text-xs sm:text-sm leading-relaxed outline-none"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingTemplate}
                className="px-6 py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
              >
                {savingTemplate ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Salvando modelo...</span>
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    <span>Salvar Modelo Padrão</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* ==================== MODAL: CRIAR / EDITAR CONTRATO ==================== */}
      {modalOpen && form && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-3xl bg-white text-slate-900 border border-slate-200 shadow-2xl max-h-[92vh] overflow-y-auto p-5 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-slate-200">
              <div>
                <h3 className="text-lg sm:text-xl font-serif font-bold text-slate-900">
                  {form.id
                    ? editingSigned
                      ? 'Gerenciar Contrato Assinado'
                      : 'Editar Contrato Pendente'
                    : 'Novo Contrato & Link Único'}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {editingSigned
                    ? 'Este contrato já foi assinado eletronicamente. O texto e os dados do cliente estão lacrados contra edição.'
                    : 'Preencha os dados iniciais do cliente. Campos deixados em branco serão preenchidos pelo próprio cliente ao abrir o link único.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setForm(null);
                }}
                className="p-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Fechar janela"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveContract} className="space-y-5">
              {/* Quick-fill from Member or Pre-reg (only for new / pending contracts) */}
              {!editingSigned && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <p className="text-xs font-bold text-slate-800">
                    Atalho opcional: puxar dados de cadastro existente
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-bold text-slate-700">
                        Vincular a uma Membra (prepara Asaas Fase 2)
                      </label>
                      <select
                        value={form.memberId}
                        onChange={(e) => handleQuickFillFromMember(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs outline-none focus:border-emerald-500"
                      >
                        <option value="">— Novo cliente (sem vínculo ainda) —</option>
                        {members.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} {m.brandName ? `(${m.brandName})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    {preRegs.length > 0 && (
                      <div className="space-y-1">
                        <label className="block text-[11px] font-bold text-slate-700">
                          Ou puxar de um Pré-cadastro
                        </label>
                        <select
                          defaultValue=""
                          onChange={(e) => handleQuickFillFromPreReg(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs outline-none focus:border-emerald-500"
                        >
                          <option value="">— Selecionar pré-cadastro —</option>
                          {preRegs.map((pr) => (
                            <option key={pr.id} value={pr.id}>
                              {pr.name} · {pr.brandName}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Client Initial Fields */}
              {!editingSigned && (
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Dados Iniciais do Cliente (Contratante)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-800">
                        Nome Completo / Razão Social *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.clientName}
                        onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                        placeholder="Ex.: Aline da Silva"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-800">
                        Nome Fantasia / Marca
                      </label>
                      <input
                        type="text"
                        value={form.clientTradeName}
                        onChange={(e) => setForm({ ...form, clientTradeName: e.target.value })}
                        placeholder="Cliente também pode preencher no link"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-800">WhatsApp</label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={15}
                        value={form.clientWhatsapp}
                        onChange={(e) =>
                          setForm({ ...form, clientWhatsapp: maskPhoneInput(e.target.value) })
                        }
                        placeholder="(11) 99999-9999"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm font-mono outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-800">E-mail</label>
                      <input
                        type="email"
                        value={form.clientEmail}
                        onChange={(e) => setForm({ ...form, clientEmail: e.target.value })}
                        placeholder="cliente@email.com (opcional agora)"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-800">
                        CPF / CNPJ (opcional agora)
                      </label>
                      <input
                        type="text"
                        value={form.clientCpfCnpj}
                        onChange={(e) =>
                          setForm({ ...form, clientCpfCnpj: maskCpfCnpj(e.target.value) })
                        }
                        placeholder="Cliente preenche no link se ficar vazio"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm font-mono outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-800">
                        Data de Nascimento (opcional agora)
                      </label>
                      <BrazilianDatePicker
                        value={form.clientBirthDate}
                        onChange={(val) => setForm({ ...form, clientBirthDate: val })}
                        theme={lightModalTheme}
                        placeholder="DD/MM/AAAA"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <label className="block text-xs font-bold text-slate-800">
                        Endereço (opcional agora)
                      </label>
                      <input
                        type="text"
                        value={form.clientAddress}
                        onChange={(e) => setForm({ ...form, clientAddress: e.target.value })}
                        placeholder="Cliente pode completar no link antes de assinar"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Plan & Values */}
              {!editingSigned && (
                <div className="space-y-4 pt-3 border-t border-slate-200">
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      01. Assinale o Plano Escolhido pelo Cliente
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(
                        [
                          ...STANDARD_CONTRACT_PLAN_KEYS,
                          'personalizado',
                        ] as ContractPlanKey[]
                      ).map((key) => {
                        const preset = CONTRACT_PLAN_PRESETS[key];
                        const selected = form.planKey === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => handleSelectContractPlan(key)}
                            className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3 ${
                              selected
                                ? 'border-[#0B3B24] bg-[#F2FBF5] shadow-xs'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <span
                              className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                                selected
                                  ? 'bg-[#0B3B24] border-[#0B3B24] text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {selected && <Check size={13} strokeWidth={3} />}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">
                                  {preset.label}
                                </span>
                                <span className="text-xs font-extrabold text-[#0B3B24] shrink-0">
                                  {preset.priceLabel}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                                {preset.periodNote}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Extra Brand Option */}
                    <div
                      className={`rounded-2xl border-2 p-3.5 space-y-3 transition-all ${
                        form.includeExtraBrand
                          ? 'border-[#15803D] bg-[#F2FBF5]'
                          : 'border-slate-200 bg-slate-50/70'
                      }`}
                    >
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.includeExtraBrand}
                          onChange={(e) => handleUpdateExtraBrandOption(e.target.checked)}
                          className="mt-0.5 w-4 h-4 accent-[#0B3B24] rounded cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="text-xs sm:text-sm font-bold text-slate-900 block">
                            Marca adicional cadastrada (cliente com mais de 1 marca no mesmo acesso)
                          </span>
                          <span className="text-[11px] text-slate-600 block mt-0.5">
                            Assinale se a cliente optou por divulgar mais de uma marca. Inclui automaticamente a cláusula adicional no contrato e no PDF (pode deixar o valor em R$ 0,00 se ainda não definido).
                          </span>
                        </div>
                      </label>

                      {form.includeExtraBrand && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 pl-7">
                          <div className="space-y-1">
                            <label className="block text-[11px] font-bold text-slate-700">
                              Qtd. de marcas extras
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={10}
                              value={form.extraBrandCount}
                              onChange={(e) =>
                                handleUpdateExtraBrandOption(true, e.target.value)
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs font-mono outline-none focus:border-emerald-500"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-bold text-slate-700">
                              Valor adicional/mês (opcional)
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={form.extraBrandMonthlyValueMasked}
                              onChange={(e) =>
                                handleUpdateExtraBrandOption(
                                  true,
                                  undefined,
                                  maskCurrencyBRL(e.target.value) || 'R$ 0,00'
                                )
                              }
                              placeholder="R$ 0,00 (a definir)"
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs font-mono font-bold outline-none focus:border-emerald-500"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[11px] font-bold text-slate-700">
                              Nome/Obs. da marca extra
                            </label>
                            <input
                              type="text"
                              value={form.extraBrandNotes}
                              onChange={(e) =>
                                handleUpdateExtraBrandOption(true, undefined, undefined, e.target.value)
                              }
                              placeholder="Ex.: 2ª marca: Ateliê..."
                              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs outline-none focus:border-emerald-500"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <p className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                      <strong>Cláusulas ajustadas automaticamente:</strong> ao escolher o plano acima (ou marcar marca adicional), o texto jurídico e as instruções de ativação já são atualizados para o modelo correspondente. Você pode conferir ou editar livremente no bloco abaixo.
                    </p>
                  </div>

                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 pt-1">
                    02. Valores & Vencimento (Pronto para Asaas)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    <div className="sm:col-span-2 lg:col-span-1 space-y-1">
                      <label className="block text-xs font-bold text-slate-800">
                        Serviço / Plano *
                      </label>
                      <input
                        type="text"
                        required
                        value={form.serviceName}
                        onChange={(e) => setForm({ ...form, serviceName: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-800">Periodicidade</label>
                      <select
                        value={form.periodicity}
                        onChange={(e) => {
                          const val = e.target.value as ContractPeriodicity;
                          const found = PERIODICITY_OPTIONS.find((o) => o.value === val);
                          setForm({
                            ...form,
                            periodicity: val,
                            periodicityLabel: found ? found.defaultTag : form.periodicityLabel,
                          });
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm outline-none focus:border-emerald-500"
                      >
                        {PERIODICITY_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-800">
                        Texto Periodicidade no PDF
                      </label>
                      <input
                        type="text"
                        value={form.periodicityLabel}
                        onChange={(e) => setForm({ ...form, periodicityLabel: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-800">
                        Mensalidade / Parcela
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={form.monthlyValueMasked}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            monthlyValueMasked: maskCurrencyBRL(e.target.value) || 'R$ 0,00',
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-mono font-bold outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-800">
                        Taxa Setup / Adesão
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={form.setupFeeMasked}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            setupFeeMasked: maskCurrencyBRL(e.target.value) || 'R$ 0,00',
                          })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-mono font-bold outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-800">
                        Dia de Vencimento (1–28)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={28}
                        value={form.billingDay}
                        onChange={(e) => setForm({ ...form, billingDay: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-mono outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-800">
                        1º Vencimento (opcional)
                      </label>
                      <BrazilianDatePicker
                        value={form.firstDueDateBr}
                        onChange={(val) => setForm({ ...form, firstDueDateBr: val })}
                        theme={lightModalTheme}
                        placeholder="DD/MM/AAAA"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Collapsible per-contract custom clauses */}
              {!editingSigned && (
                <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
                  <button
                    type="button"
                    onClick={() => setShowCustomClauses((v) => !v)}
                    className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    <span>Personalizar Título, Instruções ou Cláusulas só neste contrato</span>
                    {showCustomClauses ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>

                  {showCustomClauses && (
                    <div className="p-4 space-y-3 border-t border-slate-200 bg-white">
                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-800">
                          Título do Contrato
                        </label>
                        <input
                          type="text"
                          value={form.title}
                          onChange={(e) => setForm({ ...form, title: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-800">
                          Instruções para Ativação do Serviço
                        </label>
                        <textarea
                          rows={3}
                          value={form.activationInstructions}
                          onChange={(e) =>
                            setForm({ ...form, activationInstructions: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-800">
                          Cláusulas Contratuais
                        </label>
                        <textarea
                          rows={8}
                          value={form.clausesText}
                          onChange={(e) => setForm({ ...form, clausesText: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs leading-relaxed outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Internal Admin Notes + Status (when editing) */}
              <div className="space-y-3 pt-3 border-t border-slate-200">
                {editingSigned && (
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-800">
                      Vincular a uma Membra (Asaas Fase 2)
                    </label>
                    <select
                      value={form.memberId}
                      onChange={(e) => setForm({ ...form, memberId: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs outline-none focus:border-emerald-500"
                    >
                      <option value="">— Sem vínculo —</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} {m.brandName ? `(${m.brandName})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {form.id && (
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-800">
                      Status do Contrato
                    </label>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm({ ...form, status: e.target.value as ContractStatus })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs outline-none focus:border-emerald-500"
                    >
                      {editingSigned ? (
                        <>
                          <option value="assinado">Assinado (Vigente)</option>
                          <option value="cancelado">Cancelado / Encerrado</option>
                        </>
                      ) : (
                        <>
                          <option value="aguardando_assinatura">Aguardando assinatura</option>
                          <option value="cancelado">Cancelado</option>
                        </>
                      )}
                    </select>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-800">
                    Observações Internas da Gestão (nunca aparece para o cliente)
                  </label>
                  <textarea
                    rows={2}
                    value={form.adminNotes}
                    onChange={(e) => setForm({ ...form, adminNotes: e.target.value })}
                    placeholder="Ex.: Combinado início após evento de maio..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-xs outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    setForm(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingContract}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60 shadow-xs"
                  style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                >
                  {savingContract ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>Salvando...</span>
                    </>
                  ) : (
                    <>
                      <Save size={15} />
                      <span>{form.id ? 'Salvar Alterações' : 'Gerar Contrato e Link Único'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CÓPIA OFICIAL / PDF ==================== */}
      {viewingContract && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm overflow-y-auto p-3 sm:p-6">
          <div className="min-h-full flex items-start justify-center py-2">
            <ContractOfficialDocument
              contract={viewingContract}
              brandLogo="/easybyz-contract-logo.png"
              brandName="EASY BYZ CREATOR"
              showTopBar={true}
              insideModal={true}
              onCloseModal={() => setViewingContract(null)}
            />
          </div>
        </div>
      )}

      {/* ==================== MODAL: CÓDIGO DE ACESSO GERADO ==================== */}
      {convertedModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white text-slate-900 border border-slate-200 shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <KeyRound size={22} />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-slate-900">
                    {convertedModal.alreadyExisted
                      ? 'Cadastro Vinculado!'
                      : 'Código de Acesso Gerado!'}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {convertedModal.member.name} · {convertedModal.contract.serviceName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConvertedModal(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Fechar"
              >
                <X size={16} />
              </button>
            </div>

            <a
              href={buildMemberWelcomeWhatsAppLink(convertedModal.member, convertedModal.contract)}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-2xl border-2 border-[#25D366] bg-[#F2FBF5] hover:bg-[#E6F8EC] transition-colors p-4 text-center space-y-1.5"
              title="Clique para abrir o WhatsApp com mensagem de boas-vindas pronta"
            >
              <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-800">
                Clique no código para enviar boas-vindas no WhatsApp
              </p>
              <p className="font-mono font-extrabold text-3xl tracking-[0.25em] text-[#0B3B24]">
                {convertedModal.member.accessCode}
              </p>
              <p className="text-[11px] font-bold text-emerald-700 inline-flex items-center justify-center gap-1">
                <MessageCircle size={13} />
                <span>Abrir WhatsApp com mensagem pronta</span>
              </p>
            </a>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(convertedModal.member.accessCode);
                    onNotify('success', 'Código de acesso copiado!');
                  } catch {
                    onNotify('error', 'Não foi possível copiar o código.');
                  }
                }}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-slate-50 cursor-pointer"
              >
                <Copy size={14} />
                <span>Copiar Código</span>
              </button>
              <a
                href={buildMemberWelcomeWhatsAppLink(convertedModal.member, convertedModal.contract)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs"
                style={{ backgroundColor: '#25D366', color: '#072012' }}
              >
                <MessageCircle size={14} />
                <span>Enviar no WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
