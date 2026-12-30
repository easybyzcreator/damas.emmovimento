import crypto from 'crypto';
import express from 'express';
import type { Express, Request, Response, NextFunction } from 'express';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  initializeFirestore,
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
} from 'firebase/firestore';
import type { Firestore } from 'firebase/firestore';

// --- Local Server-Safe Types (kept self-contained so Vercel /api compiles with zero relative imports) ---

type MemberStatus = 'ativo' | 'pausado' | 'inadimplente';
type SubscriptionStatus = 'em_dia' | 'pendente' | 'inadimplente' | 'isenta';
type ServiceMode = 'presencial' | 'online' | 'ambos';
type PreRegistrationOrigin = 'externo' | 'indicacao';
type PreRegistrationStatus = 'pendente' | 'aprovado' | 'arquivado';

interface BusinessCategory {
  id: string;
  title: string;
  order: number;
  active?: boolean;
}

interface BrandProfile {
  id: string;
  memberId: string;
  brandName: string;
  ownerName: string;
  categoryId: string;
  categoryName: string;
  bio: string;
  keywords: string[];
  servicesSummary: string;
  city: string;
  serviceMode: ServiceMode;
  whatsapp: string;
  instagram?: string;
  website?: string;
  logo: string;
  active: boolean;
  featured?: boolean;
  createdAt: number;
  updatedAt: number;
}

interface MemberRecord {
  id: string;
  name: string;
  whatsapp: string;
  whatsappNormalized: string;
  email?: string;
  address?: string;
  accessCode: string;
  status: MemberStatus;
  subscriptionStatus: SubscriptionStatus;
  asaasCustomerId?: string;
  asaasSubscriptionId?: string;
  asaasInvoiceUrl?: string;
  brandId: string;
  brandIds?: string[];
  brandName?: string;
  referredBy?: string;
  notes?: string;
  opportunities?: MemberOpportunities;
  joinedAt: number;
  updatedAt: number;
}

interface QuestionnaireAnswer {
  questionId: string;
  label: string;
  answer: string;
}

interface MemberOpportunities {
  interestedLivesPodcasts: boolean;
  interestedSupplierAssociado: boolean;
  supplierContribution: string;
  interestedInPersonEvents: boolean;
  interestedSponsor: boolean;
  updatedAt?: number;
}

interface DailyShowcasePost {
  id: string;
  memberId: string;
  brandId: string;
  brandName: string;
  ownerName: string;
  categoryName: string;
  whatsapp: string;
  avatar: string;
  text: string;
  linkUrl?: string;
  images: string[];
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
}

interface CommunityEvent {
  id: string;
  title: string;
  description: string;
  dateBr: string;
  timeBr: string;
  location: string;
  priceInfo?: string;
  maxSpots?: number;
  image?: string;
  active: boolean;
  createdAt: number;
  updatedAt: number;
  interestCount?: number;
  userInterested?: boolean;
}

interface EventInterest {
  id: string;
  eventId: string;
  eventTitle: string;
  memberId: string;
  memberName: string;
  brandName: string;
  whatsapp: string;
  note?: string;
  createdAt: number;
}

interface PreRegistration {
  id: string;
  origin: PreRegistrationOrigin;
  name: string;
  brandName: string;
  categoryName: string;
  services: string;
  whatsapp: string;
  instagram?: string;
  website?: string;
  city?: string;
  message?: string;
  referredByMemberId?: string;
  referredByName?: string;
  questionnaireAnswers?: QuestionnaireAnswer[];
  status: PreRegistrationStatus;
  createdAt: number;
  reviewedAt?: number;
}

type PaymentMethodType = 'pix' | 'boleto' | 'cartao' | 'dinheiro' | 'outro';

interface FinancialPayment {
  id: string;
  memberId: string;
  memberName: string;
  brandName: string;
  dateBr: string;
  receivedAt: number;
  grossAmount: number;
  asaasFee1: number;
  asaasFee2: number;
  netAmount: number;
  paymentMethod: PaymentMethodType;
  source: 'manual' | 'asaas';
  asaasPaymentId?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

interface CommissionPayoutRecord {
  id: string;
  cycleKey: string;
  startDateBr: string;
  endDateBr: string;
  payoutDateBr: string;
  installmentsCount: number;
  grossTotal: number;
  feesTotal: number;
  netTotal: number;
  commissionRate: number;
  commissionAmount: number;
  paidAt: number;
  notes?: string;
}

type ContractStatus = 'aguardando_assinatura' | 'assinado' | 'cancelado';
type ContractPeriodicity = 'mensal' | 'trimestral' | 'semestral' | 'anual';
type ContractPlanKey =
  | 'comunidade'
  | 'comunidade_associado'
  | 'somente_associado'
  | 'personalizado';
type StandardContractPlanKey = Exclude<ContractPlanKey, 'personalizado'>;

interface ContractTemplate {
  title: string;
  contractorName: string;
  contractorBrand: string;
  contractorDocument: string;
  contractorAddress: string;
  contractorContact: string;
  defaultServiceName: string;
  defaultPeriodicity: ContractPeriodicity;
  defaultPeriodicityLabel: string;
  defaultMonthlyValue: number;
  defaultSetupFee: number;
  defaultBillingDay: number;
  activationInstructions: string;
  clausesText: string;
  planClauses?: Partial<Record<StandardContractPlanKey, string>>;
  updatedAt: number;
}

interface ContractSignatureReceipt {
  hash: string;
  fullSha256: string;
  signedAt: number;
  signedAtBr: string;
  ipAddress: string;
  userAgent: string;
  validationNotice: string;
}

interface ContractRecord {
  id: string;
  slug: string;
  status: ContractStatus;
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
  planKey?: ContractPlanKey;
  includeExtraBrand?: boolean;
  extraBrandCount?: number;
  extraBrandMonthlyValue?: number;
  extraBrandNotes?: string;
  serviceName: string;
  periodicity: ContractPeriodicity;
  periodicityLabel: string;
  monthlyValue: number;
  setupFee: number;
  billingDay: number;
  firstDueDateBr: string;
  activationInstructions: string;
  clausesText: string;
  signedName?: string;
  signatureImage?: string;
  signatureMode?: 'drawn' | 'typed';
  acceptedTerms?: boolean;
  signatureReceipt?: ContractSignatureReceipt;
  origin?: 'admin' | 'sales_page';
  checkoutUrl?: string;
  memberId?: string;
  asaasSyncStatus: 'pendente' | 'pronto' | 'sincronizado';
  asaasCustomerId?: string;
  asaasSubscriptionId?: string;
  adminNotes?: string;
  createdAt: number;
  updatedAt: number;
}

interface AssociadoBenefitPartner {
  id: string;
  businessName: string;
  professionalName?: string;
  category: string;
  benefitHeadline: string;
  benefitDetails?: string;
  howToUse?: string;
  city?: string;
  serviceMode?: ServiceMode;
  whatsapp: string;
  instagram?: string;
  website?: string;
  logo?: string;
  active: boolean;
  featured?: boolean;
  order: number;
  createdAt: number;
  updatedAt: number;
}

const CONTRACT_DOC_PREFIX = 'ctr_';
const CONTRACT_TEMPLATE_DOC_ID = 'ctr_template';
const SITE_ARTICLE_DOC_PREFIX = 'art_';
const SITE_AD_DOC_PREFIX = 'ad_';
const SITE_TESTIMONIAL_DOC_PREFIX = 'dep_';
const SITE_AD_PAYMENT_DOC_PREFIX = 'adpay_';
const SITE_AD_SETTLEMENT_DOC_PREFIX = 'adset_';

function isNonEventInterestDoc(docId: string): boolean {
  return (
    docId.startsWith(CONTRACT_DOC_PREFIX) ||
    docId.startsWith(SITE_ARTICLE_DOC_PREFIX) ||
    docId.startsWith(SITE_AD_DOC_PREFIX) ||
    docId.startsWith(SITE_TESTIMONIAL_DOC_PREFIX) ||
    docId.startsWith(SITE_AD_PAYMENT_DOC_PREFIX) ||
    docId.startsWith(SITE_AD_SETTLEMENT_DOC_PREFIX)
  );
}

interface SiteTestimonial {
  id: string;
  authorName: string;
  brandName: string;
  quote: string;
  avatar?: string;
  active: boolean;
  order: number;
  createdAt: number;
  updatedAt: number;
}

interface SiteArticleLink {
  label: string;
  url: string;
}

interface SiteArticle {
  id: string;
  title: string;
  category: string;
  subtitle?: string;
  author?: string;
  coverImage?: string;
  content: string;
  links: SiteArticleLink[];
  publishedAtBr: string;
  active: boolean;
  featured?: boolean;
  createdAt: number;
  updatedAt: number;
}

type SiteAdSize = 'pequeno' | 'medio' | 'grande';

interface SiteAd {
  id: string;
  advertiserName: string;
  size: SiteAdSize;
  image: string;
  description: string;
  ctaLabel: string;
  ctaUrl: string;
  startDateBr: string;
  endDateBr: string;
  // Uso interno exclusivo do Painel Admin — nunca retornado na API pública do /site
  monthlyValue?: number;
  installmentsCount?: number;
  paymentDueDay?: number;
  active: boolean;
  order: number;
  createdAt: number;
  updatedAt: number;
}

interface SiteAdPaymentRecord {
  id: string;
  adId: string;
  advertiserName: string;
  adSize: SiteAdSize;
  installmentNumber: number;
  installmentsTotal: number;
  dateBr: string;
  receivedAt: number;
  amount: number;
  damasShare: number; // 90%
  easyByzShare: number; // 10%
  paymentMethod: 'pix' | 'boleto' | 'cartao' | 'dinheiro' | 'outro';
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

interface SiteAdSettlementRecord {
  id: string;
  monthKey: string; // YYYY-MM
  monthLabel: string;
  paymentsCount: number;
  totalAmount: number;
  damasTotal: number; // 90%
  easyByzTotal: number; // 10%
  paidAt: number;
  notes?: string;
}

function parseAdPaymentDateMs(dateBr: string): number {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(dateBr || '').trim());
  if (!m) return Date.now();
  const dd = Number(m[1]);
  const mm = Number(m[2]);
  const yyyy = Number(m[3]);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || yyyy < 2000 || yyyy > 2100) return Date.now();
  // Noon BRT (15:00 UTC) avoids timezone day-boundary drift
  return Date.UTC(yyyy, mm - 1, dd, 15, 0, 0);
}

function parseBrDateToYmd(dateBr: string): number | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(dateBr || '').trim());
  if (!m) return null;
  const dd = Number(m[1]);
  const mm = Number(m[2]);
  const yyyy = Number(m[3]);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || yyyy < 2000 || yyyy > 2100) return null;
  return yyyy * 10000 + mm * 100 + dd;
}

function getTodayYmdBRT(): number {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = Number(parts.find((p) => p.type === 'year')?.value || '2026');
  const m = Number(parts.find((p) => p.type === 'month')?.value || '1');
  const d = Number(parts.find((p) => p.type === 'day')?.value || '1');
  return y * 10000 + m * 100 + d;
}

function isAdWithinDateWindow(ad: SiteAd): boolean {
  if (ad.active === false) return false;
  const today = getTodayYmdBRT();
  const start = parseBrDateToYmd(ad.startDateBr);
  const end = parseBrDateToYmd(ad.endDateBr);
  if (start !== null && today < start) return false;
  if (end !== null && today > end) return false;
  return true;
}

const DEFAULT_CONTRACT_TEMPLATE: ContractTemplate = {
  title: 'CONTRATO DE ADESÃO À COMUNIDADE & LICENCIAMENTO DE VITRINE DIGITAL - EASY CLUB',
  contractorName: 'PATRICIA GUIMARÃES',
  contractorBrand: 'EASY BYZ CREATOR',
  contractorDocument: '',
  contractorAddress: 'Santa Ana, CA - EUA',
  contractorContact: '',
  defaultServiceName: 'Comunidade Damas em movimento (Clube + Vitrine Pública)',
  defaultPeriodicity: 'mensal',
  defaultPeriodicityLabel: 'MENSAL (CONTRATO ANUAL)',
  defaultMonthlyValue: 69.9,
  defaultSetupFee: 0,
  defaultBillingDay: 10,
  activationInstructions: [
    'Para que a gestão da comunidade ative o seu acesso ao Clube das Membras e publique a sua marca na Vitrine Pública, a CONTRATANTE deverá seguir os passos abaixo:',
    '',
    '1. Confirmação de Cadastro e Assinatura: Preencher corretamente todos os dados cadastrais deste contrato e concluir a assinatura eletrônica ao final da página.',
    '',
    '2. Envio da Identidade Visual: Enviar o logotipo da marca em alta resolução (1080×1080, preferencialmente com fundo branco ou claro), descrição dos produtos/serviços, WhatsApp, Instagram e site (se houver).',
    '',
    '3. Pagamento da Adesão / Mensalidade: Efetuar o pagamento conforme o plano escolhido. Após a confirmação, a CONTRATADA liberará o código individual e intransferível de acesso ao Clube.',
    '',
    '4. Prazo de Ativação: A liberação da Vitrine Pública e do acesso ao Clube ocorre em até 2 dias úteis após a assinatura deste contrato e confirmação do primeiro pagamento.',
  ].join('\n'),
  clausesText: [
    'CLÁUSULA 1 – DO OBJETO',
    'O presente contrato tem por objeto a adesão da CONTRATANTE à comunidade empresarial feminina DAMAS EM MOVIMENTO, contemplando a publicação da sua marca na Vitrine Pública, acesso individual ao Clube das Membras (Vitrine do Dia 24h, busca interna e agenda de eventos) e participação no ecossistema de networking.',
    '',
    'CLÁUSULA 2 – DO ACESSO INDIVIDUAL E INTRANSFERÍVEL',
    'O acesso ao Clube das Membras e aos grupos oficiais da comunidade é estritamente pessoal e intransferível, sendo vedado o compartilhamento de senha, código individual ou acessos com terceiros não autorizados.',
    '',
    'CLÁUSULA 3 – DOS VALORES, PLANO E VENCIMENTO',
    'A CONTRATANTE opta pelo plano indicado no Quadro 03 deste instrumento, com valores expressos em moeda corrente nacional (Real - R$).',
    '3.1. O não pagamento da mensalidade até a data de vencimento poderá ocasionar a suspensão temporária da exibição da marca na Vitrine Pública e do acesso ao Clube até a regularização.',
    '3.2. Em caso de atraso superior ao prazo de tolerância, poderão incidir multa moratória de 2% sobre o valor da parcela em atraso e juros de mora de 1% ao mês.',
    '',
    'CLÁUSULA 4 – POLÍTICA DE CANCELAMENTO E REEMBOLSO',
    'A CONTRATANTE possui direito de arrependimento no prazo de 7 (sete) dias corridos contados da contratação inicial. Após esse prazo, não há reembolso de mensalidades já pagas, podendo o cancelamento futuro ser solicitado mediante aviso prévio à gestão antes do próximo ciclo de cobrança.',
    '',
    'CLÁUSULA 5 – CONDUTA, ÉTICA E RESPONSABILIDADE PELOS SERVIÇOS',
    '5.1. Cada empreendedora é integralmente responsável pela veracidade das informações publicadas em seu perfil, pelos preços praticados, pela qualidade de seus produtos/serviços e pelas negociações realizadas diretamente com clientes ou colegas.',
    '5.2. A CONTRATADA atua como facilitadora de conexões e vitrine digital, não intermediando pagamentos entre a CONTRATANTE e seus clientes finais.',
    '',
    'CLÁUSULA 6 – PRIVACIDADE E USO DE IMAGEM DA MARCA',
    'A CONTRATANTE autoriza a exibição pública do nome da marca, logotipo, descrição, cidade, Instagram, site e WhatsApp comercial na Vitrine Pública, Site Institucional e materiais de divulgação da comunidade enquanto mantiver assinatura ativa.',
    '',
    'CLÁUSULA 7 – FORO',
    'Fica eleito o foro da comarca da sede da CONTRATADA para dirimir quaisquer dúvidas ou controvérsias oriundas deste instrumento, com renúncia expressa a qualquer outro.',
  ].join('\n'),
  updatedAt: 0,
};

function sanitizeContractPeriodicity(raw: unknown): ContractPeriodicity {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'trimestral' || val === 'semestral' || val === 'anual') return val;
  return 'mensal';
}

function sanitizeContractPlanKey(raw: unknown): ContractPlanKey | undefined {
  const val = String(raw || '').trim().toLowerCase();
  if (
    val === 'comunidade' ||
    val === 'comunidade_associado' ||
    val === 'somente_associado' ||
    val === 'personalizado'
  ) {
    return val;
  }
  return undefined;
}

function sanitizePlanClauses(
  raw: unknown
): Partial<Record<StandardContractPlanKey, string>> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const out: Partial<Record<StandardContractPlanKey, string>> = {};
  const keys: StandardContractPlanKey[] = [
    'comunidade',
    'comunidade_associado',
    'somente_associado',
  ];
  for (const k of keys) {
    if (typeof obj[k] === 'string' && obj[k].trim()) {
      out[k] = cleanString(obj[k], 30000);
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function getDailyPostIdForBrand(
  memberId: string,
  primaryBrandId: string,
  targetBrandId: string
): string {
  if (!targetBrandId || targetBrandId === primaryBrandId) {
    return `daily_${memberId}`;
  }
  const safeBrand = targetBrandId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  return `daily_${memberId}_${safeBrand}`;
}

function buildContractSlug(clientName: string): string {
  const base = String(clientName || 'cliente')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  const rand = crypto.randomBytes(5).toString('hex');
  return `${base || 'contrato'}-${rand}`;
}

function formatBrasiliaTimestamp(ms: number): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toISOString();
  }
}

function extractClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim().slice(0, 80);
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return String(forwarded[0]).split(',')[0].trim().slice(0, 80);
  }
  return String(req.ip || req.socket?.remoteAddress || 'não identificado').slice(0, 80);
}

function sanitizeContractRecordPublic(contract: ContractRecord) {
  const { adminNotes: _hidden, ...publicContract } = contract;
  return publicContract;
}

const LEGACY_CONTRACT_TITLES = new Set([
  'CONTRATO DE ADESÃO À COMUNIDADE & LICENCIAMENTO DE VITRINE DIGITAL',
  'CONTRATO DE ADESÃO À COMUNIDADE & LICENCIAMENTO DE VITRINE DIGITAL - EASY GROUP',
]);

function upgradeLegacyContractDefaults<T extends {
  title?: string;
  contractorName?: string;
  contractorBrand?: string;
  contractorAddress?: string;
  contractorContact?: string;
  status?: string;
}>(record: T): T {
  // Never alter already signed contracts
  if (record.status === 'assinado') return record;
  const next = { ...record };
  if (next.title && LEGACY_CONTRACT_TITLES.has(next.title)) {
    next.title = DEFAULT_CONTRACT_TEMPLATE.title;
  }
  if (next.contractorName === 'GESTÃO DAMAS EM MOVIMENTO') {
    next.contractorName = DEFAULT_CONTRACT_TEMPLATE.contractorName;
  }
  if (next.contractorBrand === 'DAMAS EM MOVIMENTO') {
    next.contractorBrand = DEFAULT_CONTRACT_TEMPLATE.contractorBrand;
  }
  if (next.contractorAddress === 'Cabreúva - SP') {
    next.contractorAddress = DEFAULT_CONTRACT_TEMPLATE.contractorAddress;
  }
  if (next.contractorContact === 'WhatsApp Oficial da Comunidade') {
    next.contractorContact = '';
  }
  return next;
}

async function getContractTemplateFromDb(): Promise<ContractTemplate> {
  const snap = await getDoc(doc(db, 'eventos_interesses', CONTRACT_TEMPLATE_DOC_ID)).catch(() => null);
  if (snap?.exists()) {
    const raw = snap.data() as Partial<ContractTemplate>;
    return upgradeLegacyContractDefaults({
      ...DEFAULT_CONTRACT_TEMPLATE,
      ...raw,
    });
  }
  return { ...DEFAULT_CONTRACT_TEMPLATE };
}

// --- Firebase Client Initialization (scoped public Firebase web config for app-damas-em-movimento) ---

const firebaseConfig = {
  apiKey: 'AIzaSyAT85la9CrO7uRdDfFudsEv-ipon1sYV84',
  authDomain: 'app-damas-em-movimento.firebaseapp.com',
  projectId: 'app-damas-em-movimento',
  storageBucket: 'app-damas-em-movimento.firebasestorage.app',
  messagingSenderId: '653818617629',
  appId: '1:653818617629:web:ef54f24d5a732891854bf4',
  measurementId: 'G-N26CM8H0E6',
};

const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

let db: Firestore;
try {
  db = initializeFirestore(firebaseApp, {
    experimentalAutoDetectLongPolling: true,
  });
} catch {
  db = getFirestore(firebaseApp);
}

// --- Shared Pure Helpers ---

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

function normalizePhoneBR(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    return digits;
  }
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  return digits;
}

function sanitizeExternalUrl(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function roundMoney(value: number): number {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function parseDateBrToUtcMs(dateBr: string): number | null {
  const match = String(dateBr || '')
    .trim()
    .match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day, 15, 0, 0));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt.getTime();
}

function formatIsoOrNowToDateBr(isoDate?: string): string {
  const m = String(isoDate || '')
    .trim()
    .match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    return `${m[3]}/${m[2]}/${m[1]}`;
  }
  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(new Date());
  const d = parts.find((p) => p.type === 'day')?.value || '01';
  const mo = parts.find((p) => p.type === 'month')?.value || '01';
  const y = parts.find((p) => p.type === 'year')?.value || '2026';
  return `${d}/${mo}/${y}`;
}

function sanitizePaymentMethod(raw: unknown): PaymentMethodType {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'pix' || s === 'boleto' || s === 'cartao' || s === 'dinheiro' || s === 'outro') {
    return s;
  }
  if (s === 'credit_card' || s === 'debit_card') return 'cartao';
  return 'pix';
}

// --- Session & Crypto Helpers ---
// Uses persistent SHA-256 hashed 256-bit opaque session tokens stored in Firestore
// (unforgeable even if Firestore is read, and 100% immune to Vercel serverless cold starts
// and multi-instance scaling), plus optional stateless HMAC support if SESSION_SECRET is set.
const ENV_SESSION_SECRET = (process.env.SESSION_SECRET || '').trim();
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_ACTIVE_SESSIONS = 8;

interface StoredSession {
  hash: string;
  exp: number;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.startsWith('scrypt:')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

interface SessionPayload {
  role: 'admin' | 'member';
  memberId?: string;
  brandId?: string;
  exp: number;
}

function pruneAndAppendSession(
  existing: unknown,
  tokenHash: string,
  exp: number
): StoredSession[] {
  const now = Date.now();
  const valid: StoredSession[] = Array.isArray(existing)
    ? existing.filter(
        (s): s is StoredSession =>
          Boolean(s) &&
          typeof s === 'object' &&
          typeof (s as StoredSession).hash === 'string' &&
          typeof (s as StoredSession).exp === 'number' &&
          (s as StoredSession).exp > now
      )
    : [];
  valid.push({ hash: tokenHash, exp });
  return valid.slice(-MAX_ACTIVE_SESSIONS);
}

function hasValidSessionHash(sessions: unknown, rawToken: string): StoredSession | null {
  if (!Array.isArray(sessions) || !rawToken) return null;
  const candidateHash = sha256Hex(rawToken);
  const now = Date.now();
  for (const s of sessions) {
    if (
      s &&
      typeof s === 'object' &&
      typeof (s as StoredSession).hash === 'string' &&
      typeof (s as StoredSession).exp === 'number' &&
      (s as StoredSession).exp > now &&
      safeEqualStrings((s as StoredSession).hash, candidateHash)
    ) {
      return s as StoredSession;
    }
  }
  return null;
}

async function createAdminSessionToken(): Promise<string> {
  const rawToken = `a1.${crypto.randomBytes(32).toString('base64url')}`;
  const exp = Date.now() + SESSION_TTL_MS;
  const authRef = doc(db, 'configuracoes', 'admin_auth');
  const existingSnap = await getDoc(authRef);
  const existingSessions = existingSnap.exists() ? existingSnap.data()?.activeSessions : [];
  const nextSessions = pruneAndAppendSession(existingSessions, sha256Hex(rawToken), exp);
  await setDoc(authRef, { activeSessions: nextSessions }, { merge: true });
  return rawToken;
}

async function createMemberSessionToken(
  memberId: string,
  existingSessions: unknown
): Promise<string> {
  const rawToken = `m1.${memberId}.${crypto.randomBytes(32).toString('base64url')}`;
  const exp = Date.now() + SESSION_TTL_MS;
  const nextSessions = pruneAndAppendSession(existingSessions, sha256Hex(rawToken), exp);
  await updateDoc(doc(db, 'membros', memberId), { activeSessions: nextSessions });
  return rawToken;
}

function verifyLegacyHmacToken(token: string): SessionPayload | null {
  if (!ENV_SESSION_SECRET || !token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', ENV_SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  if (!safeEqualStrings(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    if (parsed.role !== 'admin' && parsed.role !== 'member') return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return '';
  return auth.slice(7).trim();
}

// --- Simple In-Memory Rate Limiter ---
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

// --- Validation Helpers ---

function cleanString(val: unknown, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function cleanImageValue(val: unknown, maxChars: number = 210_000): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > maxChars) return '';
  if (
    trimmed.startsWith('data:image/webp;base64,') ||
    trimmed.startsWith('data:image/jpeg;base64,') ||
    trimmed.startsWith('data:image/png;base64,') ||
    trimmed.startsWith('/icon-') ||
    trimmed.startsWith('/assets/')
  ) {
    return trimmed;
  }
  return sanitizeExternalUrl(trimmed);
}

function cleanKeywords(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => cleanString(item, 40))
      .filter(Boolean)
      .slice(0, 15);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/[,;\n]+/)
      .map((item) => item.trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 15);
  }
  return [];
}

function generateAccessCode(): string {
  const num = crypto.randomInt(100000, 999999);
  return String(num);
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
}

function stripUndefined<T extends Record<string, any>>(obj: T): T {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as T;
}

// --- Express Auth Middlewares ---

interface AuthedRequest extends Request {
  session?: SessionPayload;
  memberDoc?: MemberRecord;
}

async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return res
      .status(401)
      .json({ error: 'Sessão administrativa inválida ou expirada. Faça login novamente.' });
  }
  try {
    if (token.startsWith('a1.')) {
      const authSnap = await getDoc(doc(db, 'configuracoes', 'admin_auth'));
      const matched = authSnap.exists()
        ? hasValidSessionHash(authSnap.data()?.activeSessions, token)
        : null;
      if (!matched) {
        return res
          .status(401)
          .json({ error: 'Sessão administrativa inválida ou expirada. Faça login novamente.' });
      }
      req.session = { role: 'admin', exp: matched.exp };
      return next();
    }

    const legacyPayload = verifyLegacyHmacToken(token);
    if (legacyPayload && legacyPayload.role === 'admin') {
      req.session = legacyPayload;
      return next();
    }

    return res
      .status(401)
      .json({ error: 'Sessão administrativa inválida ou expirada. Faça login novamente.' });
  } catch (err) {
    console.error('[requireAdmin] Firestore error:', err);
    return res.status(500).json({ error: 'Erro ao validar sessão administrativa.' });
  }
}

async function requireMember(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return res
      .status(401)
      .json({ error: 'Sessão expirada. Entre novamente com seu WhatsApp e código.' });
  }
  try {
    let memberId = '';
    let isOpaqueToken = false;
    let legacyExp = 0;

    if (token.startsWith('m1.')) {
      const parts = token.split('.');
      if (parts.length !== 3 || !parts[1] || !parts[2]) {
        return res
          .status(401)
          .json({ error: 'Sessão expirada. Entre novamente com seu WhatsApp e código.' });
      }
      memberId = parts[1];
      isOpaqueToken = true;
    } else {
      const legacyPayload = verifyLegacyHmacToken(token);
      if (!legacyPayload || legacyPayload.role !== 'member' || !legacyPayload.memberId) {
        return res
          .status(401)
          .json({ error: 'Sessão expirada. Entre novamente com seu WhatsApp e código.' });
      }
      memberId = legacyPayload.memberId;
      legacyExp = legacyPayload.exp;
    }

    const memberSnap = await getDoc(doc(db, 'membros', memberId));
    if (!memberSnap.exists()) {
      return res.status(401).json({ error: 'Cadastro não encontrado.' });
    }
    const rawData = memberSnap.data() as Omit<MemberRecord, 'id'> & { activeSessions?: unknown };

    let exp = legacyExp;
    if (isOpaqueToken) {
      const matched = hasValidSessionHash(rawData.activeSessions, token);
      if (!matched) {
        return res
          .status(401)
          .json({ error: 'Sessão expirada. Entre novamente com seu WhatsApp e código.' });
      }
      exp = matched.exp;
    }

    const { activeSessions: _ignored, payments: _ignoredPayments, ...memberFields } = rawData as Omit<
      MemberRecord,
      'id'
    > & { activeSessions?: unknown; payments?: unknown };
    const member: MemberRecord = { id: memberSnap.id, ...memberFields };
    if (member.status !== 'ativo') {
      return res.status(403).json({
        error:
          member.status === 'inadimplente'
            ? 'Sua mensalidade está pendente. Regularize para continuar acessando o Clube.'
            : 'Seu acesso está pausado no momento. Fale com a administração.',
        status: member.status,
        invoiceUrl: member.asaasInvoiceUrl || '',
      });
    }
    req.session = { role: 'member', memberId: member.id, brandId: member.brandId, exp };
    req.memberDoc = member;
    return next();
  } catch (err) {
    console.error('[requireMember] Firestore error:', err);
    return res.status(500).json({ error: 'Erro ao validar seu acesso. Tente novamente.' });
  }
}

async function getActiveDailyPostsAndCleanup(): Promise<DailyShowcasePost[]> {
  const snap = await getDocs(collection(db, 'vitrine_diaria'));
  const now = Date.now();
  const active: DailyShowcasePost[] = [];
  const expiredDeletes: Promise<void>[] = [];

  for (const d of snap.docs) {
    const data = d.data() as Omit<DailyShowcasePost, 'id'>;
    const post: DailyShowcasePost = { id: d.id, ...data };
    if (!post.expiresAt || post.expiresAt <= now) {
      expiredDeletes.push(deleteDoc(doc(db, 'vitrine_diaria', d.id)).catch(() => undefined));
    } else {
      active.push(post);
    }
  }

  if (expiredDeletes.length > 0) {
    await Promise.all(expiredDeletes);
  }

  active.sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
  return active;
}

// --- Express App Factory ---

export function createApiApp(): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  // ===========================================================================
  // ADMIN AUTH ROUTES
  // ===========================================================================

  app.get('/api/auth/admin/status', async (_req, res) => {
    try {
      const authSnap = await getDoc(doc(db, 'configuracoes', 'admin_auth'));
      const hasHash = authSnap.exists() && typeof authSnap.data()?.passwordHash === 'string';
      if (hasHash) {
        return res.json({ configured: true, source: 'firestore' });
      }
      const envPass = (process.env.ADMIN_PASSCODE || '').trim();
      if (envPass) {
        return res.json({ configured: true, source: 'env' });
      }
      return res.json({ configured: false, source: 'unclaimed' });
    } catch (err: any) {
      console.error('[admin/status] error:', err?.message || err);
      const isPerm =
        String(err?.code || '').includes('permission') ||
        String(err?.message || '').toLowerCase().includes('permission');
      return res.status(isPerm ? 403 : 500).json({
        error: isPerm
          ? 'Permissão negada no Firebase. Publique as regras do Firestore no console do projeto app-damas-em-movimento.'
          : 'Erro ao verificar configuração do painel administrativo.',
      });
    }
  });

  app.post('/api/auth/admin/claim', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-claim:${ip}`, 10, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Muitas tentativas. Aguarde alguns minutos.' });
    }
    try {
      const authRef = doc(db, 'configuracoes', 'admin_auth');
      const existing = await getDoc(authRef);
      if (existing.exists() && typeof existing.data()?.passwordHash === 'string') {
        return res
          .status(409)
          .json({ error: 'A senha do Painel Admin já foi configurada anteriormente.' });
      }
      const password = String(req.body?.password || '').trim();
      if (password.length < 4 || password.length > 72) {
        return res.status(400).json({ error: 'Crie uma senha com pelo menos 4 caracteres.' });
      }
      const passwordHash = hashPassword(password);
      await setDoc(
        authRef,
        {
          passwordHash,
          claimedAt: Date.now(),
        },
        { merge: true }
      );
      const token = await createAdminSessionToken();
      return res.json({ token });
    } catch (err: any) {
      console.error('[admin/claim] error:', err?.message || err);
      return res.status(500).json({ error: 'Não foi possível salvar a senha do Painel Admin.' });
    }
  });

  app.post('/api/auth/admin/login', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-login:${ip}`, 12, 15 * 60 * 1000)) {
      return res
        .status(429)
        .json({ error: 'Muitas tentativas de acesso. Tente novamente em 15 minutos.' });
    }
    try {
      const password = String(req.body?.password || '').trim();
      if (!password) {
        return res.status(400).json({ error: 'Informe a senha de acesso.' });
      }

      const authSnap = await getDoc(doc(db, 'configuracoes', 'admin_auth'));
      const storedHash = authSnap.exists() ? String(authSnap.data()?.passwordHash || '') : '';
      if (storedHash) {
        if (!verifyPasswordHash(password, storedHash)) {
          return res.status(401).json({ error: 'Senha incorreta.' });
        }
        const token = await createAdminSessionToken();
        return res.json({ token });
      }

      const envPass = (process.env.ADMIN_PASSCODE || '').trim();
      if (envPass) {
        if (!safeEqualStrings(password, envPass)) {
          return res.status(401).json({ error: 'Senha incorreta.' });
        }
        const token = await createAdminSessionToken();
        return res.json({ token });
      }

      return res
        .status(409)
        .json({ error: 'Nenhuma senha configurada ainda. Crie sua senha inicial.' });
    } catch (err: any) {
      console.error('[admin/login] error:', err?.message || err);
      return res.status(500).json({ error: 'Erro ao validar login administrativo.' });
    }
  });

  app.post('/api/auth/admin/change-password', requireAdmin, async (req, res) => {
    try {
      const newPassword = String(req.body?.newPassword || '').trim();
      if (newPassword.length < 4 || newPassword.length > 72) {
        return res
          .status(400)
          .json({ error: 'A nova senha precisa ter entre 4 e 72 caracteres.' });
      }
      await setDoc(
        doc(db, 'configuracoes', 'admin_auth'),
        {
          passwordHash: hashPassword(newPassword),
          updatedAt: Date.now(),
        },
        { merge: true }
      );
      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/change-password] error:', err);
      return res.status(500).json({ error: 'Erro ao atualizar a senha.' });
    }
  });

  // ===========================================================================
  // MEMBER AUTH ROUTES (Server-side WhatsApp + PIN verification)
  // ===========================================================================

  app.post('/api/auth/member/login', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`member-login:${ip}`, 15, 15 * 60 * 1000)) {
      return res
        .status(429)
        .json({ error: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' });
    }
    try {
      const whatsappRaw = cleanString(req.body?.whatsapp, 30);
      const accessCodeRaw = cleanString(req.body?.accessCode, 20).toUpperCase();
      const whatsappNorm = normalizePhoneBR(whatsappRaw);

      if (whatsappNorm.length < 10 || !accessCodeRaw) {
        return res
          .status(400)
          .json({ error: 'Informe seu WhatsApp com DDD e o código de acesso.' });
      }

      const snap = await getDocs(
        query(collection(db, 'membros'), where('whatsappNormalized', '==', whatsappNorm))
      );

      let matched: (MemberRecord & { activeSessions?: unknown }) | null = null;
      for (const d of snap.docs) {
        const rec = {
          id: d.id,
          ...(d.data() as Omit<MemberRecord, 'id'> & { activeSessions?: unknown }),
        };
        const storedCode = String(rec.accessCode || '').trim().toUpperCase();
        if (storedCode && safeEqualStrings(accessCodeRaw, storedCode)) {
          matched = rec;
          break;
        }
      }

      if (!matched) {
        return res.status(401).json({
          error:
            'WhatsApp ou código de acesso inválidos. Confira com a administração da comunidade.',
        });
      }

      if (matched.status !== 'ativo') {
        return res.status(403).json({
          error:
            matched.status === 'inadimplente'
              ? 'Sua assinatura mensal está pendente. Regularize pelo link abaixo para liberar seu acesso na hora.'
              : 'Seu acesso ao Clube está pausado no momento. Fale com a administração.',
          status: matched.status,
          invoiceUrl: sanitizeExternalUrl(matched.asaasInvoiceUrl),
        });
      }

      const token = await createMemberSessionToken(matched.id, matched.activeSessions);

      return res.json({
        token,
        member: {
          memberId: matched.id,
          name: matched.name,
          whatsapp: matched.whatsapp,
          status: matched.status,
          subscriptionStatus: matched.subscriptionStatus,
          brandId: matched.brandId,
        },
      });
    } catch (err) {
      console.error('[member/login] error:', err);
      return res.status(500).json({ error: 'Erro ao validar seu acesso. Tente novamente.' });
    }
  });

  // ===========================================================================
  // PUBLIC PRE-REGISTRATION ("Quero fazer parte do grupo")
  // ===========================================================================

  app.post('/api/public/pre-register', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit(`pre-reg:${ip}`, 8, 30 * 60 * 1000)) {
      return res.status(429).json({ error: 'Muitos envios recentes. Aguarde alguns minutos.' });
    }
    try {
      const name = cleanString(req.body?.name, 100);
      const brandName = cleanString(req.body?.brandName, 100);
      const categoryName = cleanString(req.body?.categoryName, 80);
      const services = cleanString(req.body?.services, 400);
      const whatsapp = cleanString(req.body?.whatsapp, 30);
      const instagram = cleanString(req.body?.instagram, 100);
      const website = sanitizeExternalUrl(cleanString(req.body?.website, 200));
      const city = cleanString(req.body?.city, 80);
      const message = cleanString(req.body?.message, 1200);
      const rawAnswers = Array.isArray(req.body?.questionnaireAnswers)
        ? req.body.questionnaireAnswers
        : [];
      const questionnaireAnswers: QuestionnaireAnswer[] = rawAnswers
        .slice(0, 30)
        .map((a: any) => ({
          questionId: cleanString(a?.questionId, 80),
          label: cleanString(a?.label, 200),
          answer: cleanString(a?.answer, 1000),
        }))
        .filter((a: QuestionnaireAnswer) => a.label && a.answer);

      if (!name || !brandName || normalizePhoneBR(whatsapp).length < 10) {
        return res.status(400).json({
          error: 'Preencha seu nome, nome da marca/trabalho e um WhatsApp válido com DDD.',
        });
      }

      const id = generateId('prereg');
      const record: PreRegistration = {
        id,
        origin: 'externo',
        name,
        brandName,
        categoryName: categoryName || 'Outros',
        services,
        whatsapp,
        instagram,
        website,
        city,
        message,
        questionnaireAnswers: questionnaireAnswers.length > 0 ? questionnaireAnswers : undefined,
        status: 'pendente',
        createdAt: Date.now(),
      };

      await setDoc(doc(db, 'pre_cadastros', id), stripUndefined(record));
      return res.status(201).json({ ok: true, id });
    } catch (err) {
      console.error('[public/pre-register] error:', err);
      return res
        .status(500)
        .json({ error: 'Não foi possível enviar seu pré-cadastro. Tente novamente.' });
    }
  });

  // ===========================================================================
  // EXCLUSIVE MEMBERS CLUB ROUTES (/api/club/*)
  // ===========================================================================

  async function getOwnedBrandsForMember(member: MemberRecord): Promise<BrandProfile[]> {
    const ownedSnap = await getDocs(
      query(collection(db, 'marcas'), where('memberId', '==', member.id))
    );
    const byId = new Map<string, BrandProfile>();
    for (const d of ownedSnap.docs) {
      byId.set(d.id, { id: d.id, ...(d.data() as Omit<BrandProfile, 'id'>) });
    }
    if (member.brandId && !byId.has(member.brandId)) {
      const primarySnap = await getDoc(doc(db, 'marcas', member.brandId)).catch(() => null);
      if (primarySnap?.exists()) {
        byId.set(primarySnap.id, {
          id: primarySnap.id,
          ...(primarySnap.data() as Omit<BrandProfile, 'id'>),
        });
      }
    }
    const list = Array.from(byId.values());
    list.sort((a, b) => {
      if (a.id === member.brandId) return -1;
      if (b.id === member.brandId) return 1;
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
    return list;
  }

  async function syncAllMemberBrandsActive(member: MemberRecord, active: boolean, now: number) {
    const owned = await getOwnedBrandsForMember(member);
    await Promise.all(
      owned.map((b) =>
        updateDoc(doc(db, 'marcas', b.id), { active, updatedAt: now }).catch(() => undefined)
      )
    );
  }

  app.get('/api/club/feed', requireMember, async (req: AuthedRequest, res) => {
    try {
      const member = req.memberDoc!;
      const [dailyPosts, eventsSnap, interestsSnap, allBrandsSnap] = await Promise.all([
        getActiveDailyPostsAndCleanup(),
        getDocs(collection(db, 'eventos')),
        getDocs(collection(db, 'eventos_interesses')),
        getDocs(collection(db, 'marcas')),
      ]);

      const interestCounts = new Map<string, number>();
      const myInterestedEvents = new Set<string>();

      for (const d of interestsSnap.docs) {
        if (isNonEventInterestDoc(d.id)) continue;
        const item = d.data() as EventInterest;
        interestCounts.set(item.eventId, (interestCounts.get(item.eventId) || 0) + 1);
        if (item.memberId === member.id) {
          myInterestedEvents.add(item.eventId);
        }
      }

      const events: CommunityEvent[] = eventsSnap.docs
        .map((d) => {
          const ev = { id: d.id, ...(d.data() as Omit<CommunityEvent, 'id'>) };
          return {
            ...ev,
            interestCount: interestCounts.get(d.id) || 0,
            userInterested: myInterestedEvents.has(d.id),
          };
        })
        .filter((ev) => ev.active)
        .sort((a, b) => b.createdAt - a.createdAt);

      const allBrands: BrandProfile[] = allBrandsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<BrandProfile, 'id'>),
      }));

      const myBrands = allBrands
        .filter((b) => b.memberId === member.id || (member.brandId && b.id === member.brandId))
        .sort((a, b) => {
          if (a.id === member.brandId) return -1;
          if (b.id === member.brandId) return 1;
          return (a.createdAt || 0) - (b.createdAt || 0);
        });

      const myBrand: BrandProfile | null = myBrands[0] || null;

      const myDailyPosts = dailyPosts.filter((p) => p.memberId === member.id);
      const myDailyPost =
        myDailyPosts.find((p) => p.brandId === member.brandId || p.id === `daily_${member.id}`) ||
        myDailyPosts[0] ||
        null;

      const directoryBrands: BrandProfile[] = allBrands
        .filter((b) => b.active)
        .sort((a, b) => a.brandName.localeCompare(b.brandName, 'pt-BR'));

      return res.json({
        member: {
          memberId: member.id,
          name: member.name,
          whatsapp: member.whatsapp,
          status: member.status,
          subscriptionStatus: member.subscriptionStatus,
          brandId: member.brandId,
          brandIds: myBrands.map((b) => b.id),
        },
        myBrand,
        myBrands,
        myOpportunities: member.opportunities || null,
        myDailyPost,
        myDailyPosts,
        dailyPosts,
        events,
        directoryBrands,
      });
    } catch (err) {
      console.error('[club/feed] error:', err);
      return res.status(500).json({ error: 'Erro ao carregar o Clube.' });
    }
  });

  app.post('/api/club/daily-post', requireMember, async (req: AuthedRequest, res) => {
    try {
      const member = req.memberDoc!;
      const text = cleanString(req.body?.text, 1500);
      const linkUrl = sanitizeExternalUrl(cleanString(req.body?.linkUrl, 300));
      const requestedBrandId = cleanString(req.body?.brandId, 120);
      const rawImages = Array.isArray(req.body?.images) ? req.body.images : [];

      if (rawImages.length > 5) {
        return res
          .status(400)
          .json({ error: 'Você pode incluir no máximo 5 imagens na sua Vitrine do Dia.' });
      }

      const cleanedImages = rawImages
        .map((img: unknown) => cleanImageValue(img, 195_000))
        .filter(Boolean);

      if (cleanedImages.length === 0 && !text) {
        return res
          .status(400)
          .json({ error: 'Adicione pelo menos 1 imagem ou um texto para publicar.' });
      }

      const totalChars =
        cleanedImages.reduce((acc: number, s: string) => acc + s.length, 0) + text.length;
      if (totalChars > 920_000) {
        return res.status(413).json({
          error:
            'As imagens juntas excederam o limite de tamanho. Tente selecionar fotos um pouco mais leves.',
        });
      }

      const ownedBrands = await getOwnedBrandsForMember(member);
      let brand: BrandProfile | null = null;
      if (requestedBrandId) {
        brand = ownedBrands.find((b) => b.id === requestedBrandId) || null;
        if (!brand) {
          return res.status(403).json({
            error: 'Você não tem permissão para publicar por esta marca.',
          });
        }
      } else {
        brand = ownedBrands[0] || null;
      }

      const targetBrandId = brand?.id || member.brandId || '';
      const postId = getDailyPostIdForBrand(member.id, member.brandId || '', targetBrandId);
      const existingSnap = await getDoc(doc(db, 'vitrine_diaria', postId));
      const now = Date.now();

      let createdAt = now;
      let expiresAt = now + TWENTY_FOUR_HOURS_MS;

      if (existingSnap.exists()) {
        const existingData = existingSnap.data() as DailyShowcasePost;
        if (existingData.expiresAt && existingData.expiresAt > now) {
          createdAt = existingData.createdAt || now;
          expiresAt = existingData.expiresAt;
        }
      }

      const post: DailyShowcasePost = {
        id: postId,
        memberId: member.id,
        brandId: targetBrandId,
        brandName: brand?.brandName || member.brandName || member.name,
        ownerName: brand?.ownerName || member.name,
        categoryName: brand?.categoryName || 'Comunidade',
        whatsapp: brand?.whatsapp || member.whatsapp,
        avatar: brand?.logo || '/icon-192.png',
        text,
        linkUrl,
        images: cleanedImages,
        createdAt,
        updatedAt: now,
        expiresAt,
      };

      await setDoc(doc(db, 'vitrine_diaria', postId), stripUndefined(post));
      return res.json({ post });
    } catch (err) {
      console.error('[club/daily-post] error:', err);
      return res.status(500).json({ error: 'Erro ao publicar sua Vitrine do Dia.' });
    }
  });

  app.delete('/api/club/daily-post', requireMember, async (req: AuthedRequest, res) => {
    try {
      const member = req.memberDoc!;
      const requestedBrandId = cleanString(
        (req.query?.brandId as string) || req.body?.brandId,
        120
      );
      let targetBrandId = member.brandId || '';
      if (requestedBrandId) {
        const ownedBrands = await getOwnedBrandsForMember(member);
        const found = ownedBrands.find((b) => b.id === requestedBrandId);
        if (!found) {
          return res.status(403).json({
            error: 'Você não tem permissão para remover a publicação desta marca.',
          });
        }
        targetBrandId = found.id;
      }
      const postId = getDailyPostIdForBrand(member.id, member.brandId || '', targetBrandId);
      await deleteDoc(doc(db, 'vitrine_diaria', postId));
      return res.json({ ok: true });
    } catch (err) {
      console.error('[club/daily-post DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao remover sua publicação.' });
    }
  });

  app.put('/api/club/my-brand', requireMember, async (req: AuthedRequest, res) => {
    try {
      const member = req.memberDoc!;
      const requestedBrandId = cleanString(req.body?.brandId, 120);
      const primaryBrandId = member.brandId || `brand_${member.id}`;
      let brandId = primaryBrandId;

      if (requestedBrandId && requestedBrandId !== primaryBrandId) {
        const ownedBrands = await getOwnedBrandsForMember(member);
        const found = ownedBrands.find((b) => b.id === requestedBrandId);
        if (!found) {
          return res.status(403).json({
            error: 'Você não tem permissão para editar esta marca.',
          });
        }
        brandId = found.id;
      }

      const brandName = cleanString(req.body?.brandName, 100);
      const ownerName = cleanString(req.body?.ownerName, 100) || member.name;
      const categoryId = cleanString(req.body?.categoryId, 80);
      const bio = cleanString(req.body?.bio, 1200);
      const servicesSummary = cleanString(req.body?.servicesSummary, 300);
      const keywords = cleanKeywords(req.body?.keywords);
      const city = cleanString(req.body?.city, 80);
      const serviceModeRaw = cleanString(req.body?.serviceMode, 20);
      const serviceMode: ServiceMode =
        serviceModeRaw === 'presencial' || serviceModeRaw === 'online' || serviceModeRaw === 'ambos'
          ? serviceModeRaw
          : 'ambos';
      const whatsapp = cleanString(req.body?.whatsapp, 30) || member.whatsapp;
      const instagram = cleanString(req.body?.instagram, 120);
      const website = sanitizeExternalUrl(cleanString(req.body?.website, 200));
      const logo = cleanImageValue(req.body?.logo, 200_000);

      if (!brandName) {
        return res.status(400).json({ error: 'Informe o nome da sua marca ou negócio.' });
      }

      let categoryName = 'Outros';
      if (categoryId) {
        const catSnap = await getDoc(doc(db, 'categorias', categoryId));
        if (catSnap.exists()) {
          categoryName = String(catSnap.data()?.title || 'Outros');
        }
      }

      const existingSnap = await getDoc(doc(db, 'marcas', brandId));
      const existing = existingSnap.exists() ? (existingSnap.data() as BrandProfile) : null;
      const now = Date.now();

      const updatedBrand: BrandProfile = {
        id: brandId,
        memberId: member.id,
        brandName,
        ownerName,
        categoryId: categoryId || existing?.categoryId || '',
        categoryName,
        bio,
        keywords,
        servicesSummary,
        city,
        serviceMode,
        whatsapp,
        instagram,
        website,
        logo: logo || existing?.logo || '/icon-512.png',
        active: existing ? existing.active : true,
        featured: existing?.featured || false,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };

      await setDoc(doc(db, 'marcas', brandId), stripUndefined(updatedBrand));

      const rawOpp = req.body?.opportunities;
      const memberUpdate: Record<string, any> = {
        updatedAt: now,
      };
      if (brandId === primaryBrandId) {
        memberUpdate.brandId = brandId;
        memberUpdate.brandName = brandName;
      }
      if (rawOpp && typeof rawOpp === 'object') {
        const interestedSupplierAssociado = Boolean(rawOpp.interestedSupplierAssociado);
        memberUpdate.opportunities = {
          interestedLivesPodcasts: Boolean(rawOpp.interestedLivesPodcasts),
          interestedSupplierAssociado,
          supplierContribution: cleanString(rawOpp.supplierContribution, 1000),
          interestedInPersonEvents: Boolean(rawOpp.interestedInPersonEvents),
          interestedSponsor: Boolean(rawOpp.interestedSponsor),
          updatedAt: now,
        };
      }

      await updateDoc(doc(db, 'membros', member.id), memberUpdate);

      return res.json({
        brand: updatedBrand,
        opportunities: memberUpdate.opportunities || member.opportunities || null,
      });
    } catch (err) {
      console.error('[club/my-brand] error:', err);
      return res.status(500).json({ error: 'Erro ao salvar os dados da sua marca.' });
    }
  });

  app.post('/api/club/events/:eventId/interest', requireMember, async (req: AuthedRequest, res) => {
    try {
      const member = req.memberDoc!;
      const eventId = cleanString(req.params.eventId, 100);
      const note = cleanString(req.body?.note, 300);

      const evSnap = await getDoc(doc(db, 'eventos', eventId));
      if (!evSnap.exists()) {
        return res.status(404).json({ error: 'Evento não encontrado.' });
      }
      const ev = evSnap.data() as CommunityEvent;

      const interestId = `${eventId}__${member.id}`;
      const interestRef = doc(db, 'eventos_interesses', interestId);
      const existing = await getDoc(interestRef);

      if (existing.exists()) {
        await deleteDoc(interestRef);
        return res.json({ interested: false });
      }

      const record: EventInterest = {
        id: interestId,
        eventId,
        eventTitle: ev.title,
        memberId: member.id,
        memberName: member.name,
        brandName: member.brandName || member.name,
        whatsapp: member.whatsapp,
        note,
        createdAt: Date.now(),
      };
      await setDoc(interestRef, stripUndefined(record));
      return res.json({ interested: true });
    } catch (err) {
      console.error('[club/events/interest] error:', err);
      return res.status(500).json({ error: 'Erro ao registrar seu interesse no evento.' });
    }
  });

  app.post('/api/club/referrals', requireMember, async (req: AuthedRequest, res) => {
    try {
      const member = req.memberDoc!;
      const name = cleanString(req.body?.name, 100);
      const brandName = cleanString(req.body?.brandName, 100);
      const categoryName = cleanString(req.body?.categoryName, 80);
      const services = cleanString(req.body?.services, 400);
      const whatsapp = cleanString(req.body?.whatsapp, 30);
      const instagram = cleanString(req.body?.instagram, 100);
      const website = sanitizeExternalUrl(cleanString(req.body?.website, 200));
      const city = cleanString(req.body?.city, 80);
      const message = cleanString(req.body?.message, 600);

      if (!name || !brandName || normalizePhoneBR(whatsapp).length < 10) {
        return res.status(400).json({
          error: 'Informe o nome da indicada, o negócio/marca dela e o WhatsApp com DDD.',
        });
      }

      const id = generateId('ind');
      const record: PreRegistration = {
        id,
        origin: 'indicacao',
        name,
        brandName,
        categoryName: categoryName || 'Outros',
        services,
        whatsapp,
        instagram,
        website,
        city,
        message,
        referredByMemberId: member.id,
        referredByName: member.name,
        status: 'pendente',
        createdAt: Date.now(),
      };

      await setDoc(doc(db, 'pre_cadastros', id), stripUndefined(record));
      return res.status(201).json({ ok: true, id });
    } catch (err) {
      console.error('[club/referrals] error:', err);
      return res.status(500).json({ error: 'Erro ao enviar sua indicação.' });
    }
  });

  // ===========================================================================
  // ADMIN PANEL ROUTES (/api/admin/*)
  // ===========================================================================

  app.get('/api/admin/dashboard', requireAdmin, async (_req, res) => {
    try {
      const [
        membersSnap,
        brandsSnap,
        preRegsSnap,
        dailyPosts,
        eventsSnap,
        interestsSnap,
        categoriesSnap,
      ] = await Promise.all([
        getDocs(collection(db, 'membros')),
        getDocs(collection(db, 'marcas')),
        getDocs(collection(db, 'pre_cadastros')),
        getActiveDailyPostsAndCleanup(),
        getDocs(collection(db, 'eventos')),
        getDocs(collection(db, 'eventos_interesses')),
        getDocs(collection(db, 'categorias')),
      ]);

      const contractsByMemberId = new Map<string, Partial<ContractRecord>>();
      const contractsByWhatsapp = new Map<string, Partial<ContractRecord>>();
      for (const d of interestsSnap.docs) {
        if (!d.id.startsWith(CONTRACT_DOC_PREFIX) || d.id === CONTRACT_TEMPLATE_DOC_ID) continue;
        const ctr = d.data() as Partial<ContractRecord>;
        if (!ctr) continue;
        const ts = Number(ctr.updatedAt || ctr.createdAt || 0);
        if (ctr.memberId) {
          const prev = contractsByMemberId.get(ctr.memberId);
          if (!prev || ts >= Number(prev.updatedAt || prev.createdAt || 0)) {
            contractsByMemberId.set(ctr.memberId, ctr);
          }
        }
        const wNorm = normalizePhoneBR(ctr.clientWhatsapp || '');
        if (wNorm.length >= 10) {
          const prev = contractsByWhatsapp.get(wNorm);
          if (!prev || ts >= Number(prev.updatedAt || prev.createdAt || 0)) {
            contractsByWhatsapp.set(wNorm, ctr);
          }
        }
      }

      const allPayments: FinancialPayment[] = [];
      const members: MemberRecord[] = membersSnap.docs
        .map((d) => {
          const {
            activeSessions: _ignored,
            payments: rawPayments,
            ...rest
          } = d.data() as Omit<MemberRecord, 'id'> & {
            activeSessions?: unknown;
            payments?: unknown;
          };
          if (Array.isArray(rawPayments)) {
            for (const p of rawPayments) {
              if (p && typeof p === 'object' && typeof (p as FinancialPayment).id === 'string') {
                const pay = p as FinancialPayment;
                allPayments.push({
                  ...pay,
                  memberId: pay.memberId || d.id,
                  memberName: pay.memberName || rest.name || '',
                  brandName: pay.brandName || rest.brandName || '',
                });
              }
            }
          }
          const linkedContract =
            contractsByMemberId.get(d.id) ||
            contractsByWhatsapp.get(normalizePhoneBR(rest.whatsapp || ''));
          const resolvedEmail = rest.email || linkedContract?.clientEmail || '';
          const resolvedAddress = rest.address || linkedContract?.clientAddress || '';
          return {
            id: d.id,
            ...rest,
            email: resolvedEmail || undefined,
            address: resolvedAddress || undefined,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

      allPayments.sort((a, b) => (b.receivedAt || b.createdAt) - (a.receivedAt || a.createdAt));

      const brands: BrandProfile[] = brandsSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<BrandProfile, 'id'>) }))
        .sort((a, b) => a.brandName.localeCompare(b.brandName, 'pt-BR'));

      const preRegistrations: PreRegistration[] = preRegsSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<PreRegistration, 'id'>) }))
        .sort((a, b) => b.createdAt - a.createdAt);

      const events: CommunityEvent[] = eventsSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityEvent, 'id'>) }))
        .sort((a, b) => b.createdAt - a.createdAt);

      const eventInterests: EventInterest[] = interestsSnap.docs
        .filter((d) => !isNonEventInterestDoc(d.id))
        .map((d) => ({ id: d.id, ...(d.data() as Omit<EventInterest, 'id'>) }))
        .sort((a, b) => b.createdAt - a.createdAt);

      const categories: BusinessCategory[] = categoriesSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<BusinessCategory, 'id'>) }))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

      return res.json({
        members,
        brands,
        preRegistrations,
        dailyPosts,
        events,
        eventInterests,
        categories,
        payments: allPayments,
        asaasConfigured: Boolean(
          (process.env.ASAAS_API_KEY || '').trim() && (process.env.ASAAS_WEBHOOK_TOKEN || '').trim()
        ),
      });
    } catch (err) {
      console.error('[admin/dashboard] error:', err);
      return res
        .status(500)
        .json({ error: 'Erro ao carregar os dados do painel administrativo.' });
    }
  });

  app.post('/api/admin/members', requireAdmin, async (req, res) => {
    try {
      const name = cleanString(req.body?.name, 100);
      const whatsapp = cleanString(req.body?.whatsapp, 30);
      const whatsappNormalized = normalizePhoneBR(whatsapp);
      const email = cleanString(req.body?.email, 160);
      const address = cleanString(req.body?.address, 240);
      const brandName = cleanString(req.body?.brandName, 100) || name;
      const categoryId = cleanString(req.body?.categoryId, 80);
      const bio = cleanString(req.body?.bio, 1200);
      const servicesSummary = cleanString(req.body?.servicesSummary, 300);
      const keywords = cleanKeywords(req.body?.keywords);
      const city = cleanString(req.body?.city, 80);
      const serviceModeRaw = cleanString(req.body?.serviceMode, 20);
      const serviceMode: ServiceMode =
        serviceModeRaw === 'presencial' || serviceModeRaw === 'online' || serviceModeRaw === 'ambos'
          ? serviceModeRaw
          : 'ambos';
      const instagram = cleanString(req.body?.instagram, 120);
      const website = sanitizeExternalUrl(cleanString(req.body?.website, 200));
      const logo = cleanImageValue(req.body?.logo, 200_000) || '/icon-512.png';
      const statusRaw = cleanString(req.body?.status, 20);
      const status: MemberStatus =
        statusRaw === 'ativo' || statusRaw === 'pausado' || statusRaw === 'inadimplente'
          ? statusRaw
          : 'ativo';
      const subRaw = cleanString(req.body?.subscriptionStatus, 20);
      const subscriptionStatus: SubscriptionStatus =
        subRaw === 'em_dia' ||
        subRaw === 'pendente' ||
        subRaw === 'inadimplente' ||
        subRaw === 'isenta'
          ? subRaw
          : 'em_dia';
      const accessCode =
        cleanString(req.body?.accessCode, 20).toUpperCase() || generateAccessCode();
      const asaasInvoiceUrl = sanitizeExternalUrl(cleanString(req.body?.asaasInvoiceUrl, 300));
      const notes = cleanString(req.body?.notes, 500);
      const referredBy = cleanString(req.body?.referredBy, 100);

      if (!name || whatsappNormalized.length < 10) {
        return res.status(400).json({ error: 'Informe o nome e um WhatsApp válido com DDD.' });
      }

      let categoryName = 'Outros';
      if (categoryId) {
        const catSnap = await getDoc(doc(db, 'categorias', categoryId));
        if (catSnap.exists()) {
          categoryName = String(catSnap.data()?.title || 'Outros');
        }
      }

      const now = Date.now();
      const memberId = generateId('mem');
      const brandId = `brand_${memberId}`;

      const memberDoc: MemberRecord = {
        id: memberId,
        name,
        whatsapp,
        whatsappNormalized,
        email: email || undefined,
        address: address || undefined,
        accessCode,
        status,
        subscriptionStatus,
        asaasInvoiceUrl,
        brandId,
        brandIds: [brandId],
        brandName,
        referredBy,
        notes,
        joinedAt: now,
        updatedAt: now,
      };

      const brandDoc: BrandProfile = {
        id: brandId,
        memberId,
        brandName,
        ownerName: name,
        categoryId,
        categoryName,
        bio,
        keywords,
        servicesSummary,
        city,
        serviceMode,
        whatsapp,
        instagram,
        website,
        logo,
        active: status === 'ativo',
        featured: Boolean(req.body?.featured),
        createdAt: now,
        updatedAt: now,
      };

      await Promise.all([
        setDoc(doc(db, 'membros', memberId), stripUndefined(memberDoc)),
        setDoc(doc(db, 'marcas', brandId), stripUndefined(brandDoc)),
      ]);

      return res.status(201).json({ member: memberDoc, brand: brandDoc });
    } catch (err) {
      console.error('[admin/members POST] error:', err);
      return res.status(500).json({ error: 'Erro ao cadastrar membra.' });
    }
  });

  app.patch('/api/admin/members/:memberId', requireAdmin, async (req, res) => {
    try {
      const memberId = cleanString(req.params.memberId, 100);
      const memberRef = doc(db, 'membros', memberId);
      const memberSnap = await getDoc(memberRef);
      if (!memberSnap.exists()) {
        return res.status(404).json({ error: 'Membra não encontrada.' });
      }
      const rawCurrent = memberSnap.data() as Omit<MemberRecord, 'id'> & {
        activeSessions?: StoredSession[];
        payments?: FinancialPayment[];
      };
      const {
        activeSessions: existingSessions,
        payments: existingPayments,
        ...currentFields
      } = rawCurrent;
      const current: MemberRecord = { id: memberSnap.id, ...currentFields };
      const now = Date.now();

      const nextName = req.body?.name !== undefined ? cleanString(req.body.name, 100) : current.name;
      const nextWhatsapp =
        req.body?.whatsapp !== undefined ? cleanString(req.body.whatsapp, 30) : current.whatsapp;
      const nextWhatsappNorm = normalizePhoneBR(nextWhatsapp);
      const nextStatus: MemberStatus =
        req.body?.status === 'ativo' ||
        req.body?.status === 'pausado' ||
        req.body?.status === 'inadimplente'
          ? req.body.status
          : current.status;
      const nextSubStatus: SubscriptionStatus =
        req.body?.subscriptionStatus === 'em_dia' ||
        req.body?.subscriptionStatus === 'pendente' ||
        req.body?.subscriptionStatus === 'inadimplente' ||
        req.body?.subscriptionStatus === 'isenta'
          ? req.body.subscriptionStatus
          : current.subscriptionStatus;
      const nextCode =
        req.body?.regenerateCode === true
          ? generateAccessCode()
          : req.body?.accessCode !== undefined
            ? cleanString(req.body.accessCode, 20).toUpperCase() || current.accessCode
            : current.accessCode;
      const nextBrandName =
        req.body?.brandName !== undefined
          ? cleanString(req.body.brandName, 100)
          : current.brandName || nextName;
      const nextInvoiceUrl =
        req.body?.asaasInvoiceUrl !== undefined
          ? sanitizeExternalUrl(cleanString(req.body.asaasInvoiceUrl, 300))
          : current.asaasInvoiceUrl || '';
      const nextNotes =
        req.body?.notes !== undefined ? cleanString(req.body.notes, 500) : current.notes || '';
      const nextEmail =
        req.body?.email !== undefined ? cleanString(req.body.email, 160) : current.email || '';
      const nextAddress =
        req.body?.address !== undefined
          ? cleanString(req.body.address, 240)
          : current.address || '';

      const updatedMember: MemberRecord = {
        ...current,
        name: nextName,
        whatsapp: nextWhatsapp,
        whatsappNormalized: nextWhatsappNorm,
        email: nextEmail || undefined,
        address: nextAddress || undefined,
        accessCode: nextCode,
        status: nextStatus,
        subscriptionStatus: nextSubStatus,
        brandName: nextBrandName,
        asaasInvoiceUrl: nextInvoiceUrl,
        notes: nextNotes,
        updatedAt: now,
      };

      const codeChanged = nextCode !== current.accessCode;
      await setDoc(
        memberRef,
        stripUndefined({
          ...updatedMember,
          activeSessions: codeChanged ? [] : existingSessions || [],
          payments: Array.isArray(existingPayments) ? existingPayments : [],
        })
      );

      const brandId = current.brandId || `brand_${memberId}`;
      const brandRef = doc(db, 'marcas', brandId);
      const brandSnap = await getDoc(brandRef);
      const existingBrand = brandSnap.exists() ? (brandSnap.data() as BrandProfile) : null;

      const categoryId =
        req.body?.categoryId !== undefined
          ? cleanString(req.body.categoryId, 80)
          : existingBrand?.categoryId || '';
      let categoryName = existingBrand?.categoryName || 'Outros';
      if (categoryId) {
        const catSnap = await getDoc(doc(db, 'categorias', categoryId));
        if (catSnap.exists()) {
          categoryName = String(catSnap.data()?.title || 'Outros');
        }
      }

      const nextLogo =
        req.body?.logo !== undefined
          ? cleanImageValue(req.body.logo, 200_000) || existingBrand?.logo || '/icon-512.png'
          : existingBrand?.logo || '/icon-512.png';

      const updatedBrand: BrandProfile = {
        id: brandId,
        memberId,
        brandName: nextBrandName,
        ownerName: nextName,
        categoryId,
        categoryName,
        bio: req.body?.bio !== undefined ? cleanString(req.body.bio, 1200) : existingBrand?.bio || '',
        keywords:
          req.body?.keywords !== undefined
            ? cleanKeywords(req.body.keywords)
            : existingBrand?.keywords || [],
        servicesSummary:
          req.body?.servicesSummary !== undefined
            ? cleanString(req.body.servicesSummary, 300)
            : existingBrand?.servicesSummary || '',
        city:
          req.body?.city !== undefined ? cleanString(req.body.city, 80) : existingBrand?.city || '',
        serviceMode:
          req.body?.serviceMode === 'presencial' ||
          req.body?.serviceMode === 'online' ||
          req.body?.serviceMode === 'ambos'
            ? req.body.serviceMode
            : existingBrand?.serviceMode || 'ambos',
        whatsapp: nextWhatsapp,
        instagram:
          req.body?.instagram !== undefined
            ? cleanString(req.body.instagram, 120)
            : existingBrand?.instagram || '',
        website:
          req.body?.website !== undefined
            ? sanitizeExternalUrl(cleanString(req.body.website, 200))
            : existingBrand?.website || '',
        logo: nextLogo,
        active:
          req.body?.brandActive !== undefined
            ? Boolean(req.body.brandActive)
            : nextStatus === 'ativo',
        featured:
          req.body?.featured !== undefined
            ? Boolean(req.body.featured)
            : existingBrand?.featured || false,
        createdAt: existingBrand?.createdAt || now,
        updatedAt: now,
      };

      await setDoc(brandRef, stripUndefined(updatedBrand));

      // Keep any secondary brands' active status synced with the member's access status
      if (nextStatus !== current.status) {
        const ownedBrands = await getOwnedBrandsForMember(updatedMember);
        await Promise.all(
          ownedBrands
            .filter((b) => b.id !== brandId)
            .map((b) =>
              updateDoc(doc(db, 'marcas', b.id), {
                active: nextStatus === 'ativo',
                updatedAt: now,
              }).catch(() => undefined)
            )
        );
      }

      return res.json({ member: updatedMember, brand: updatedBrand });
    } catch (err) {
      console.error('[admin/members PATCH] error:', err);
      return res.status(500).json({ error: 'Erro ao atualizar dados da membra.' });
    }
  });

  app.post('/api/admin/members/:memberId/brands', requireAdmin, async (req, res) => {
    try {
      const memberId = cleanString(req.params.memberId, 100);
      const memberRef = doc(db, 'membros', memberId);
      const memberSnap = await getDoc(memberRef);
      if (!memberSnap.exists()) {
        return res.status(404).json({ error: 'Membra não encontrada.' });
      }
      const memberData = { id: memberSnap.id, ...(memberSnap.data() as Omit<MemberRecord, 'id'>) };

      const brandName = cleanString(req.body?.brandName, 100);
      if (!brandName) {
        return res.status(400).json({ error: 'Informe o nome da nova marca.' });
      }

      const categoryId = cleanString(req.body?.categoryId, 80);
      let categoryName = 'Outros';
      if (categoryId) {
        const catSnap = await getDoc(doc(db, 'categorias', categoryId));
        if (catSnap.exists()) {
          categoryName = String(catSnap.data()?.title || 'Outros');
        }
      }

      const serviceModeRaw = cleanString(req.body?.serviceMode, 20);
      const serviceMode: ServiceMode =
        serviceModeRaw === 'presencial' || serviceModeRaw === 'online' || serviceModeRaw === 'ambos'
          ? serviceModeRaw
          : 'ambos';

      const now = Date.now();
      const brandId = generateId('brand');
      const newBrand: BrandProfile = {
        id: brandId,
        memberId,
        brandName,
        ownerName: cleanString(req.body?.ownerName, 100) || memberData.name,
        categoryId,
        categoryName,
        bio: cleanString(req.body?.bio, 1200),
        keywords: cleanKeywords(req.body?.keywords),
        servicesSummary: cleanString(req.body?.servicesSummary, 300),
        city: cleanString(req.body?.city, 80),
        serviceMode,
        whatsapp: cleanString(req.body?.whatsapp, 30) || memberData.whatsapp,
        instagram: cleanString(req.body?.instagram, 120),
        website: sanitizeExternalUrl(cleanString(req.body?.website, 200)),
        logo: cleanImageValue(req.body?.logo, 200_000) || '/icon-512.png',
        active: memberData.status === 'ativo',
        featured: Boolean(req.body?.featured),
        createdAt: now,
        updatedAt: now,
      };

      const existingIds = Array.isArray(memberData.brandIds)
        ? memberData.brandIds
        : memberData.brandId
          ? [memberData.brandId]
          : [];
      const nextBrandIds = Array.from(new Set([...existingIds, brandId]));

      await Promise.all([
        setDoc(doc(db, 'marcas', brandId), stripUndefined(newBrand)),
        updateDoc(memberRef, { brandIds: nextBrandIds, updatedAt: now }),
      ]);

      return res.status(201).json({
        brand: newBrand,
        member: { ...memberData, brandIds: nextBrandIds, updatedAt: now },
      });
    } catch (err) {
      console.error('[admin/members/:memberId/brands POST] error:', err);
      return res.status(500).json({ error: 'Erro ao adicionar marca para esta membra.' });
    }
  });

  app.patch('/api/admin/members/:memberId/brands/:brandId', requireAdmin, async (req, res) => {
    try {
      const memberId = cleanString(req.params.memberId, 100);
      const brandId = cleanString(req.params.brandId, 120);
      const brandRef = doc(db, 'marcas', brandId);
      const [memberSnap, brandSnap] = await Promise.all([
        getDoc(doc(db, 'membros', memberId)),
        getDoc(brandRef),
      ]);
      if (!memberSnap.exists()) {
        return res.status(404).json({ error: 'Membra não encontrada.' });
      }
      if (!brandSnap.exists()) {
        return res.status(404).json({ error: 'Marca não encontrada.' });
      }
      const existingBrand = brandSnap.data() as BrandProfile;
      if (existingBrand.memberId !== memberId) {
        return res.status(403).json({ error: 'Esta marca não pertence a esta membra.' });
      }

      const nextBrandName =
        req.body?.brandName !== undefined
          ? cleanString(req.body.brandName, 100)
          : existingBrand.brandName;
      if (!nextBrandName) {
        return res.status(400).json({ error: 'Informe o nome da marca.' });
      }

      const categoryId =
        req.body?.categoryId !== undefined
          ? cleanString(req.body.categoryId, 80)
          : existingBrand.categoryId || '';
      let categoryName = existingBrand.categoryName || 'Outros';
      if (categoryId) {
        const catSnap = await getDoc(doc(db, 'categorias', categoryId));
        if (catSnap.exists()) {
          categoryName = String(catSnap.data()?.title || 'Outros');
        }
      }

      const now = Date.now();
      const updatedBrand: BrandProfile = {
        ...existingBrand,
        id: brandId,
        memberId,
        brandName: nextBrandName,
        ownerName:
          req.body?.ownerName !== undefined
            ? cleanString(req.body.ownerName, 100) || existingBrand.ownerName
            : existingBrand.ownerName,
        categoryId,
        categoryName,
        bio: req.body?.bio !== undefined ? cleanString(req.body.bio, 1200) : existingBrand.bio || '',
        keywords:
          req.body?.keywords !== undefined
            ? cleanKeywords(req.body.keywords)
            : existingBrand.keywords || [],
        servicesSummary:
          req.body?.servicesSummary !== undefined
            ? cleanString(req.body.servicesSummary, 300)
            : existingBrand.servicesSummary || '',
        city: req.body?.city !== undefined ? cleanString(req.body.city, 80) : existingBrand.city || '',
        serviceMode:
          req.body?.serviceMode === 'presencial' ||
          req.body?.serviceMode === 'online' ||
          req.body?.serviceMode === 'ambos'
            ? req.body.serviceMode
            : existingBrand.serviceMode || 'ambos',
        whatsapp:
          req.body?.whatsapp !== undefined
            ? cleanString(req.body.whatsapp, 30) || existingBrand.whatsapp
            : existingBrand.whatsapp,
        instagram:
          req.body?.instagram !== undefined
            ? cleanString(req.body.instagram, 120)
            : existingBrand.instagram || '',
        website:
          req.body?.website !== undefined
            ? sanitizeExternalUrl(cleanString(req.body.website, 200))
            : existingBrand.website || '',
        logo:
          req.body?.logo !== undefined
            ? cleanImageValue(req.body.logo, 200_000) || existingBrand.logo || '/icon-512.png'
            : existingBrand.logo || '/icon-512.png',
        active:
          req.body?.brandActive !== undefined ? Boolean(req.body.brandActive) : existingBrand.active,
        featured:
          req.body?.featured !== undefined ? Boolean(req.body.featured) : existingBrand.featured || false,
        updatedAt: now,
      };

      await setDoc(brandRef, stripUndefined(updatedBrand));
      return res.json({ brand: updatedBrand });
    } catch (err) {
      console.error('[admin/members/:memberId/brands/:brandId PATCH] error:', err);
      return res.status(500).json({ error: 'Erro ao atualizar marca adicional.' });
    }
  });

  app.delete('/api/admin/members/:memberId/brands/:brandId', requireAdmin, async (req, res) => {
    try {
      const memberId = cleanString(req.params.memberId, 100);
      const brandId = cleanString(req.params.brandId, 120);
      const memberRef = doc(db, 'membros', memberId);
      const [memberSnap, brandSnap] = await Promise.all([
        getDoc(memberRef),
        getDoc(doc(db, 'marcas', brandId)),
      ]);
      if (!memberSnap.exists()) {
        return res.status(404).json({ error: 'Membra não encontrada.' });
      }
      const memberData = memberSnap.data() as Omit<MemberRecord, 'id'>;
      if (memberData.brandId === brandId) {
        return res.status(400).json({
          error: 'Não é possível remover a marca principal aqui. Edite os dados dela ou exclua o cadastro da membra.',
        });
      }
      if (!brandSnap.exists() || brandSnap.data()?.memberId !== memberId) {
        return res.status(404).json({ error: 'Marca adicional não encontrada.' });
      }

      const nextBrandIds = (Array.isArray(memberData.brandIds) ? memberData.brandIds : []).filter(
        (id) => id !== brandId
      );
      const postId = getDailyPostIdForBrand(memberId, memberData.brandId || '', brandId);

      await Promise.all([
        deleteDoc(doc(db, 'marcas', brandId)),
        deleteDoc(doc(db, 'vitrine_diaria', postId)).catch(() => undefined),
        updateDoc(memberRef, { brandIds: nextBrandIds, updatedAt: Date.now() }),
      ]);

      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/members/:memberId/brands/:brandId DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao excluir marca adicional.' });
    }
  });

  app.delete('/api/admin/members/:memberId', requireAdmin, async (req, res) => {
    try {
      const memberId = cleanString(req.params.memberId, 100);
      const memberSnap = await getDoc(doc(db, 'membros', memberId));
      const memberData = memberSnap.exists()
        ? ({ id: memberSnap.id, ...(memberSnap.data() as Omit<MemberRecord, 'id'>) } as MemberRecord)
        : null;
      const ownedBrands = memberData ? await getOwnedBrandsForMember(memberData) : [];
      const brandDeletes = ownedBrands.map((b) =>
        deleteDoc(doc(db, 'marcas', b.id)).catch(() => undefined)
      );
      const postDeletes = ownedBrands.map((b) =>
        deleteDoc(
          doc(db, 'vitrine_diaria', getDailyPostIdForBrand(memberId, memberData?.brandId || '', b.id))
        ).catch(() => undefined)
      );

      await Promise.all([
        deleteDoc(doc(db, 'membros', memberId)),
        deleteDoc(doc(db, 'vitrine_diaria', `daily_${memberId}`)).catch(() => undefined),
        ...brandDeletes,
        ...postDeletes,
      ]);

      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/members DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao excluir membra.' });
    }
  });

  app.post('/api/admin/pre-registrations/:id/approve', requireAdmin, async (req, res) => {
    try {
      const id = cleanString(req.params.id, 100);
      const preRef = doc(db, 'pre_cadastros', id);
      const preSnap = await getDoc(preRef);
      if (!preSnap.exists()) {
        return res.status(404).json({ error: 'Pré-cadastro não encontrado.' });
      }
      const pre = { id: preSnap.id, ...(preSnap.data() as Omit<PreRegistration, 'id'>) };
      const now = Date.now();
      const memberId = generateId('mem');
      const brandId = `brand_${memberId}`;
      const accessCode = generateAccessCode();

      const catsSnap = await getDocs(collection(db, 'categorias'));
      let matchedCatId = '';
      let matchedCatName = pre.categoryName || 'Outros';
      for (const d of catsSnap.docs) {
        const title = String(d.data()?.title || '');
        if (title.toLowerCase() === matchedCatName.toLowerCase()) {
          matchedCatId = d.id;
          matchedCatName = title;
          break;
        }
      }

      const memberDoc: MemberRecord = {
        id: memberId,
        name: pre.name,
        whatsapp: pre.whatsapp,
        whatsappNormalized: normalizePhoneBR(pre.whatsapp),
        accessCode,
        status: 'ativo',
        subscriptionStatus: 'pendente',
        brandId,
        brandName: pre.brandName,
        referredBy: pre.referredByName || '',
        notes: pre.message || '',
        joinedAt: now,
        updatedAt: now,
      };

      const brandDoc: BrandProfile = {
        id: brandId,
        memberId,
        brandName: pre.brandName,
        ownerName: pre.name,
        categoryId: matchedCatId,
        categoryName: matchedCatName,
        bio: pre.message || pre.services || '',
        keywords: cleanKeywords(pre.services),
        servicesSummary: pre.services || '',
        city: pre.city || '',
        serviceMode: 'ambos',
        whatsapp: pre.whatsapp,
        instagram: pre.instagram || '',
        website: sanitizeExternalUrl(pre.website || ''),
        logo: '/icon-512.png',
        active: true,
        featured: false,
        createdAt: now,
        updatedAt: now,
      };

      await Promise.all([
        setDoc(doc(db, 'membros', memberId), stripUndefined(memberDoc)),
        setDoc(doc(db, 'marcas', brandId), stripUndefined(brandDoc)),
        updateDoc(preRef, { status: 'aprovado', reviewedAt: now }),
      ]);

      return res.json({ member: memberDoc, brand: brandDoc });
    } catch (err) {
      console.error('[admin/pre-registrations/approve] error:', err);
      return res.status(500).json({ error: 'Erro ao aprovar pré-cadastro.' });
    }
  });

  app.patch('/api/admin/pre-registrations/:id', requireAdmin, async (req, res) => {
    try {
      const id = cleanString(req.params.id, 100);
      const status: PreRegistrationStatus =
        req.body?.status === 'pendente' ||
        req.body?.status === 'aprovado' ||
        req.body?.status === 'arquivado'
          ? req.body.status
          : 'arquivado';
      await updateDoc(doc(db, 'pre_cadastros', id), { status, reviewedAt: Date.now() });
      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/pre-registrations PATCH] error:', err);
      return res.status(500).json({ error: 'Erro ao atualizar status do pré-cadastro.' });
    }
  });

  app.delete('/api/admin/pre-registrations/:id', requireAdmin, async (req, res) => {
    try {
      const id = cleanString(req.params.id, 100);
      await deleteDoc(doc(db, 'pre_cadastros', id));
      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/pre-registrations DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao excluir registro.' });
    }
  });

  app.patch('/api/admin/daily-posts/:postId', requireAdmin, async (req, res) => {
    try {
      const postId = cleanString(req.params.postId, 120);
      const postRef = doc(db, 'vitrine_diaria', postId);
      const postSnap = await getDoc(postRef);
      if (!postSnap.exists()) {
        return res.status(404).json({ error: 'Publicação não encontrada.' });
      }
      const existing = { id: postSnap.id, ...(postSnap.data() as Omit<DailyShowcasePost, 'id'>) };
      const text =
        req.body?.text !== undefined ? cleanString(req.body.text, 1500) : existing.text || '';
      const linkUrl =
        req.body?.linkUrl !== undefined
          ? sanitizeExternalUrl(cleanString(req.body.linkUrl, 300))
          : existing.linkUrl || '';
      const rawImages = Array.isArray(req.body?.images) ? req.body.images : existing.images || [];
      if (rawImages.length > 5) {
        return res.status(400).json({ error: 'Máximo de 5 imagens por publicação.' });
      }
      const cleanedImages = rawImages
        .map((img: unknown) => cleanImageValue(img, 195_000))
        .filter(Boolean);
      if (cleanedImages.length === 0 && !text) {
        return res
          .status(400)
          .json({ error: 'A publicação precisa ter pelo menos 1 imagem ou um texto.' });
      }
      const totalChars =
        cleanedImages.reduce((acc: number, s: string) => acc + s.length, 0) + text.length;
      if (totalChars > 920_000) {
        return res.status(413).json({
          error: 'As imagens juntas ultrapassam o limite. Tente usar imagens um pouco mais leves.',
        });
      }
      const updated: DailyShowcasePost = {
        ...existing,
        text,
        linkUrl,
        images: cleanedImages,
        updatedAt: Date.now(),
      };
      await setDoc(postRef, stripUndefined(updated));
      return res.json({ post: updated });
    } catch (err) {
      console.error('[admin/daily-posts PATCH] error:', err);
      return res.status(500).json({ error: 'Erro ao editar publicação da Vitrine do Dia.' });
    }
  });

  app.delete('/api/admin/daily-posts/:postId', requireAdmin, async (req, res) => {
    try {
      const postId = cleanString(req.params.postId, 120);
      await deleteDoc(doc(db, 'vitrine_diaria', postId));
      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/daily-posts DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao remover publicação da Vitrine do Dia.' });
    }
  });

  // --- Financial & Commission Payment Routes (stored on membros/{memberId}.payments & configuracoes/geral) ---

  app.post('/api/admin/payments', requireAdmin, async (req, res) => {
    try {
      const memberId = cleanString(req.body?.memberId, 100);
      const dateBr = cleanString(req.body?.dateBr, 20);
      const receivedAt = parseDateBrToUtcMs(dateBr);
      const grossRaw = Number(req.body?.grossAmount);
      const fee1Raw = req.body?.asaasFee1 !== undefined ? Number(req.body.asaasFee1) : 1.99;
      const fee2Raw = req.body?.asaasFee2 !== undefined ? Number(req.body.asaasFee2) : 0.99;
      const paymentMethod = sanitizePaymentMethod(req.body?.paymentMethod);
      const notes = cleanString(req.body?.notes, 300);
      const markMemberPaid = req.body?.markMemberPaid !== false;

      if (!memberId) {
        return res.status(400).json({ error: 'Selecione a membra que realizou o pagamento.' });
      }
      if (!receivedAt) {
        return res.status(400).json({ error: 'Informe uma data válida no formato DD/MM/AAAA.' });
      }
      if (!Number.isFinite(grossRaw) || grossRaw <= 0 || grossRaw > 100_000) {
        return res.status(400).json({ error: 'Informe um valor recebido válido maior que zero.' });
      }
      if (!Number.isFinite(fee1Raw) || fee1Raw < 0 || fee1Raw > 1000) {
        return res.status(400).json({ error: 'Taxa Asaas 1 inválida.' });
      }
      if (!Number.isFinite(fee2Raw) || fee2Raw < 0 || fee2Raw > 1000) {
        return res.status(400).json({ error: 'Taxa Asaas 2 inválida.' });
      }

      const memberRef = doc(db, 'membros', memberId);
      const memberSnap = await getDoc(memberRef);
      if (!memberSnap.exists()) {
        return res.status(404).json({ error: 'Membra não encontrada.' });
      }
      const memberData = memberSnap.data() as Omit<MemberRecord, 'id'> & {
        payments?: FinancialPayment[];
      };
      const existingPayments = Array.isArray(memberData.payments) ? memberData.payments : [];

      const grossAmount = roundMoney(grossRaw);
      const asaasFee1 = roundMoney(fee1Raw);
      const asaasFee2 = roundMoney(fee2Raw);
      const netAmount = roundMoney(Math.max(0, grossAmount - asaasFee1 - asaasFee2));
      const now = Date.now();

      const newPayment: FinancialPayment = stripUndefined({
        id: generateId('pay'),
        memberId,
        memberName: memberData.name || '',
        brandName: memberData.brandName || memberData.name || '',
        dateBr,
        receivedAt,
        grossAmount,
        asaasFee1,
        asaasFee2,
        netAmount,
        paymentMethod,
        source: 'manual',
        notes,
        createdAt: now,
        updatedAt: now,
      });

      const nextPayments = [...existingPayments, newPayment].slice(-240);
      const memberPatch: Record<string, any> = {
        payments: nextPayments,
        updatedAt: now,
      };
      if (markMemberPaid) {
        memberPatch.status = 'ativo';
        memberPatch.subscriptionStatus = 'em_dia';
      }

      await updateDoc(memberRef, memberPatch);
      if (markMemberPaid) {
        await syncAllMemberBrandsActive({ id: memberId, ...memberData }, true, now);
      }

      return res.status(201).json({ payment: newPayment });
    } catch (err) {
      console.error('[admin/payments POST] error:', err);
      return res.status(500).json({ error: 'Erro ao registrar recebimento.' });
    }
  });

  app.patch('/api/admin/payments/:memberId/:paymentId', requireAdmin, async (req, res) => {
    try {
      const memberId = cleanString(req.params.memberId, 100);
      const paymentId = cleanString(req.params.paymentId, 100);
      const memberRef = doc(db, 'membros', memberId);
      const memberSnap = await getDoc(memberRef);
      if (!memberSnap.exists()) {
        return res.status(404).json({ error: 'Membra não encontrada.' });
      }
      const memberData = memberSnap.data() as Omit<MemberRecord, 'id'> & {
        payments?: FinancialPayment[];
      };
      const existingPayments = Array.isArray(memberData.payments) ? memberData.payments : [];
      const idx = existingPayments.findIndex((p) => p.id === paymentId);
      if (idx === -1) {
        return res.status(404).json({ error: 'Lançamento financeiro não encontrado.' });
      }
      const current = existingPayments[idx];
      const nextDateBr =
        req.body?.dateBr !== undefined ? cleanString(req.body.dateBr, 20) : current.dateBr;
      const nextReceivedAt = parseDateBrToUtcMs(nextDateBr);
      if (!nextReceivedAt) {
        return res.status(400).json({ error: 'Informe uma data válida no formato DD/MM/AAAA.' });
      }
      const grossRaw =
        req.body?.grossAmount !== undefined ? Number(req.body.grossAmount) : current.grossAmount;
      const fee1Raw =
        req.body?.asaasFee1 !== undefined ? Number(req.body.asaasFee1) : current.asaasFee1;
      const fee2Raw =
        req.body?.asaasFee2 !== undefined ? Number(req.body.asaasFee2) : current.asaasFee2;
      if (!Number.isFinite(grossRaw) || grossRaw <= 0 || grossRaw > 100_000) {
        return res.status(400).json({ error: 'Valor recebido inválido.' });
      }
      if (!Number.isFinite(fee1Raw) || fee1Raw < 0 || !Number.isFinite(fee2Raw) || fee2Raw < 0) {
        return res.status(400).json({ error: 'Taxas Asaas inválidas.' });
      }

      const grossAmount = roundMoney(grossRaw);
      const asaasFee1 = roundMoney(fee1Raw);
      const asaasFee2 = roundMoney(fee2Raw);
      const netAmount = roundMoney(Math.max(0, grossAmount - asaasFee1 - asaasFee2));

      const updatedPayment: FinancialPayment = stripUndefined({
        ...current,
        memberName: memberData.name || current.memberName,
        brandName: memberData.brandName || current.brandName,
        dateBr: nextDateBr,
        receivedAt: nextReceivedAt,
        grossAmount,
        asaasFee1,
        asaasFee2,
        netAmount,
        paymentMethod:
          req.body?.paymentMethod !== undefined
            ? sanitizePaymentMethod(req.body.paymentMethod)
            : current.paymentMethod,
        notes: req.body?.notes !== undefined ? cleanString(req.body.notes, 300) : current.notes || '',
        updatedAt: Date.now(),
      });

      const nextPayments = [...existingPayments];
      nextPayments[idx] = updatedPayment;
      await updateDoc(memberRef, { payments: nextPayments, updatedAt: Date.now() });

      return res.json({ payment: updatedPayment });
    } catch (err) {
      console.error('[admin/payments PATCH] error:', err);
      return res.status(500).json({ error: 'Erro ao atualizar lançamento financeiro.' });
    }
  });

  app.delete('/api/admin/payments/:memberId/:paymentId', requireAdmin, async (req, res) => {
    try {
      const memberId = cleanString(req.params.memberId, 100);
      const paymentId = cleanString(req.params.paymentId, 100);
      const memberRef = doc(db, 'membros', memberId);
      const memberSnap = await getDoc(memberRef);
      if (!memberSnap.exists()) {
        return res.status(404).json({ error: 'Membra não encontrada.' });
      }
      const memberData = memberSnap.data() as { payments?: FinancialPayment[] };
      const existingPayments = Array.isArray(memberData.payments) ? memberData.payments : [];
      const nextPayments = existingPayments.filter((p) => p.id !== paymentId);
      await updateDoc(memberRef, { payments: nextPayments, updatedAt: Date.now() });
      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/payments DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao excluir lançamento financeiro.' });
    }
  });

  app.put('/api/admin/financial-config', requireAdmin, async (req, res) => {
    try {
      const rateRaw = Number(req.body?.commissionRate);
      const fee1Raw = Number(req.body?.asaasFee1);
      const fee2Raw = Number(req.body?.asaasFee2);

      const commissionRate =
        Number.isFinite(rateRaw) && rateRaw >= 0 && rateRaw <= 100 ? roundMoney(rateRaw) : 10;
      const asaasFee1 =
        Number.isFinite(fee1Raw) && fee1Raw >= 0 && fee1Raw <= 500 ? roundMoney(fee1Raw) : 1.99;
      const asaasFee2 =
        Number.isFinite(fee2Raw) && fee2Raw >= 0 && fee2Raw <= 500 ? roundMoney(fee2Raw) : 0.99;
      const commissionBeneficiary = cleanString(req.body?.commissionBeneficiary, 120);
      const commissionPixKey = cleanString(req.body?.commissionPixKey, 160);

      const config = {
        commissionRate,
        asaasFee1,
        asaasFee2,
        commissionBeneficiary,
        commissionPixKey,
      };
      await setDoc(doc(db, 'configuracoes', 'geral'), config, { merge: true });
      return res.json({ ok: true, config });
    } catch (err) {
      console.error('[admin/financial-config PUT] error:', err);
      return res.status(500).json({ error: 'Erro ao salvar configurações financeiras.' });
    }
  });

  app.post('/api/admin/commission-payouts', requireAdmin, async (req, res) => {
    try {
      const cycleKey = cleanString(req.body?.cycleKey, 20);
      const startDateBr = cleanString(req.body?.startDateBr, 20);
      const endDateBr = cleanString(req.body?.endDateBr, 20);
      const payoutDateBr = cleanString(req.body?.payoutDateBr, 20);
      const installmentsCount = Math.max(0, Math.floor(Number(req.body?.installmentsCount) || 0));
      const grossTotal = roundMoney(Math.max(0, Number(req.body?.grossTotal) || 0));
      const feesTotal = roundMoney(Math.max(0, Number(req.body?.feesTotal) || 0));
      const netTotal = roundMoney(Math.max(0, Number(req.body?.netTotal) || 0));
      const commissionRate = roundMoney(
        Math.min(100, Math.max(0, Number(req.body?.commissionRate) || 0))
      );
      const commissionAmount = roundMoney(Math.max(0, Number(req.body?.commissionAmount) || 0));
      const notes = cleanString(req.body?.notes, 300);

      if (!startDateBr || !endDateBr || !payoutDateBr) {
        return res.status(400).json({ error: 'Datas do ciclo de comissão inválidas.' });
      }

      const settingsRef = doc(db, 'configuracoes', 'geral');
      const snap = await getDoc(settingsRef);
      const existing =
        snap.exists() && Array.isArray(snap.data()?.commissionPayouts)
          ? (snap.data()?.commissionPayouts as CommissionPayoutRecord[])
          : [];

      const payout: CommissionPayoutRecord = stripUndefined({
        id: generateId('com'),
        cycleKey: cycleKey || `${startDateBr}_${endDateBr}`,
        startDateBr,
        endDateBr,
        payoutDateBr,
        installmentsCount,
        grossTotal,
        feesTotal,
        netTotal,
        commissionRate,
        commissionAmount,
        paidAt: Date.now(),
        notes,
      });

      const nextPayouts = [payout, ...existing.filter((p) => p.cycleKey !== payout.cycleKey)].slice(
        0,
        48
      );

      await setDoc(settingsRef, { commissionPayouts: nextPayouts }, { merge: true });
      return res.status(201).json({ payout, commissionPayouts: nextPayouts });
    } catch (err) {
      console.error('[admin/commission-payouts POST] error:', err);
      return res.status(500).json({ error: 'Erro ao registrar pagamento da comissão.' });
    }
  });

  app.delete('/api/admin/commission-payouts/:payoutId', requireAdmin, async (req, res) => {
    try {
      const payoutId = cleanString(req.params.payoutId, 100);
      const settingsRef = doc(db, 'configuracoes', 'geral');
      const snap = await getDoc(settingsRef);
      const existing =
        snap.exists() && Array.isArray(snap.data()?.commissionPayouts)
          ? (snap.data()?.commissionPayouts as CommissionPayoutRecord[])
          : [];
      const nextPayouts = existing.filter((p) => p.id !== payoutId);
      await setDoc(settingsRef, { commissionPayouts: nextPayouts }, { merge: true });
      return res.json({ ok: true, commissionPayouts: nextPayouts });
    } catch (err) {
      console.error('[admin/commission-payouts DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao estornar registro de pagamento de comissão.' });
    }
  });

  app.post('/api/admin/events', requireAdmin, async (req, res) => {
    try {
      const title = cleanString(req.body?.title, 140);
      const description = cleanString(req.body?.description, 1500);
      const dateBr = cleanString(req.body?.dateBr, 20);
      const timeBr = cleanString(req.body?.timeBr, 20);
      const location = cleanString(req.body?.location, 200);
      const priceInfo = cleanString(req.body?.priceInfo, 100);
      const maxSpotsNum = Number(req.body?.maxSpots);
      const maxSpots =
        Number.isFinite(maxSpotsNum) && maxSpotsNum > 0 ? Math.floor(maxSpotsNum) : undefined;
      const image = cleanImageValue(req.body?.image, 200_000);
      const active = req.body?.active !== false;

      if (!title || !dateBr) {
        return res.status(400).json({ error: 'Informe o título e a data do evento (DD/MM/AAAA).' });
      }

      const id = generateId('ev');
      const now = Date.now();
      const eventDoc: CommunityEvent = {
        id,
        title,
        description,
        dateBr,
        timeBr,
        location,
        priceInfo,
        maxSpots,
        image,
        active,
        createdAt: now,
        updatedAt: now,
      };

      await setDoc(doc(db, 'eventos', id), stripUndefined(eventDoc));
      return res.status(201).json({ event: eventDoc });
    } catch (err) {
      console.error('[admin/events POST] error:', err);
      return res.status(500).json({ error: 'Erro ao criar evento.' });
    }
  });

  app.patch('/api/admin/events/:eventId', requireAdmin, async (req, res) => {
    try {
      const eventId = cleanString(req.params.eventId, 100);
      const evRef = doc(db, 'eventos', eventId);
      const snap = await getDoc(evRef);
      if (!snap.exists()) {
        return res.status(404).json({ error: 'Evento não encontrado.' });
      }
      const current = { id: snap.id, ...(snap.data() as Omit<CommunityEvent, 'id'>) };
      const maxSpotsNum =
        req.body?.maxSpots !== undefined ? Number(req.body.maxSpots) : current.maxSpots;
      const updated: CommunityEvent = {
        ...current,
        title: req.body?.title !== undefined ? cleanString(req.body.title, 140) : current.title,
        description:
          req.body?.description !== undefined
            ? cleanString(req.body.description, 1500)
            : current.description,
        dateBr: req.body?.dateBr !== undefined ? cleanString(req.body.dateBr, 20) : current.dateBr,
        timeBr: req.body?.timeBr !== undefined ? cleanString(req.body.timeBr, 20) : current.timeBr,
        location:
          req.body?.location !== undefined
            ? cleanString(req.body.location, 200)
            : current.location,
        priceInfo:
          req.body?.priceInfo !== undefined
            ? cleanString(req.body.priceInfo, 100)
            : current.priceInfo,
        maxSpots:
          maxSpotsNum && Number.isFinite(maxSpotsNum) && maxSpotsNum > 0
            ? Math.floor(maxSpotsNum)
            : undefined,
        image:
          req.body?.image !== undefined
            ? cleanImageValue(req.body.image, 200_000)
            : current.image || '',
        active: req.body?.active !== undefined ? Boolean(req.body.active) : current.active,
        updatedAt: Date.now(),
      };
      await setDoc(evRef, stripUndefined(updated));
      return res.json({ event: updated });
    } catch (err) {
      console.error('[admin/events PATCH] error:', err);
      return res.status(500).json({ error: 'Erro ao atualizar evento.' });
    }
  });

  app.delete('/api/admin/events/:eventId', requireAdmin, async (req, res) => {
    try {
      const eventId = cleanString(req.params.eventId, 100);
      await deleteDoc(doc(db, 'eventos', eventId));
      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/events DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao excluir evento.' });
    }
  });

  app.delete('/api/admin/event-interests/:interestId', requireAdmin, async (req, res) => {
    try {
      const interestId = cleanString(req.params.interestId, 160);
      await deleteDoc(doc(db, 'eventos_interesses', interestId));
      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/event-interests DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao remover interessada.' });
    }
  });

  app.post('/api/admin/categories', requireAdmin, async (req, res) => {
    try {
      const title = cleanString(req.body?.title, 80);
      const order = Number.isFinite(Number(req.body?.order)) ? Number(req.body.order) : 99;
      if (!title) {
        return res.status(400).json({ error: 'Informe o nome da categoria.' });
      }
      const id = cleanString(req.body?.id, 80) || generateId('cat');
      const catDoc: BusinessCategory = {
        id,
        title,
        order,
        active: req.body?.active !== false,
      };
      await setDoc(doc(db, 'categorias', id), catDoc);
      return res.status(201).json({ category: catDoc });
    } catch (err) {
      console.error('[admin/categories POST] error:', err);
      return res.status(500).json({ error: 'Erro ao salvar categoria.' });
    }
  });

  app.delete('/api/admin/categories/:id', requireAdmin, async (req, res) => {
    try {
      const id = cleanString(req.params.id, 80);
      await deleteDoc(doc(db, 'categorias', id));
      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/categories DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao excluir categoria.' });
    }
  });

  app.put('/api/admin/settings', requireAdmin, async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, any>;

      const routeKeys: Array<'vitrine' | 'site' | 'clube' | 'admin'> = [
        'vitrine',
        'site',
        'clube',
        'admin',
      ];
      const cleanedPageThemes: Record<string, Record<string, unknown>> = {};
      if (body.pageThemes && typeof body.pageThemes === 'object') {
        for (const rk of routeKeys) {
          const rawTheme = (body.pageThemes as Record<string, any>)[rk];
          if (rawTheme && typeof rawTheme === 'object') {
            const bgMode =
              rawTheme.backgroundMode === 'none' || rawTheme.backgroundMode === 'custom'
                ? rawTheme.backgroundMode
                : 'inherit';
            cleanedPageThemes[rk] = stripUndefined({
              enabled: Boolean(rawTheme.enabled),
              backgroundMode: bgMode,
              backgroundImage:
                bgMode === 'custom' ? cleanImageValue(rawTheme.backgroundImage, 145_000) : '',
              darkMode: typeof rawTheme.darkMode === 'boolean' ? rawTheme.darkMode : undefined,
              primaryColor: cleanString(rawTheme.primaryColor, 30),
              buttonColor: cleanString(rawTheme.buttonColor, 30),
              glassColor: cleanString(rawTheme.glassColor, 40),
              textColor: cleanString(rawTheme.textColor, 30),
              brandTextColor: cleanString(rawTheme.brandTextColor, 30),
              categoryTextColor: cleanString(rawTheme.categoryTextColor, 30),
              detailsColor: cleanString(rawTheme.detailsColor, 30),
            });
          }
        }
      }

      const cleaned: Record<string, any> = {
        brandName: cleanString(body.brandName, 100) || 'Damas em movimento',
        slogan: cleanString(body.slogan, 240),
        slug: cleanString(body.slug, 80) || 'damas-em-movimento',
        logo: cleanImageValue(body.logo, 150_000) || '/icon-512.png',
        backgroundImage: cleanImageValue(body.backgroundImage, 160_000),
        primaryColor: cleanString(body.primaryColor, 30) || '#865d39',
        buttonColor: cleanString(body.buttonColor, 30) || '#865d39',
        glassColor: cleanString(body.glassColor, 40) || '#161210',
        textColor: cleanString(body.textColor, 30) || '#f5f0ea',
        categoryTextColor: cleanString(body.categoryTextColor, 30),
        brandTextColor: cleanString(body.brandTextColor, 30),
        detailsColor: cleanString(body.detailsColor, 30),
        darkMode: Boolean(body.darkMode),
        pageThemes: cleanedPageThemes,
        adminWhatsapp: cleanString(body.adminWhatsapp, 30),
        instagramUrl: cleanString(body.instagramUrl, 160),
        whatsappGroupUrl: sanitizeExternalUrl(cleanString(body.whatsappGroupUrl, 300)),
        joinQuestionnaireWhatsapp:
          body.joinQuestionnaireWhatsapp !== undefined
            ? cleanString(body.joinQuestionnaireWhatsapp, 30)
            : undefined,
        joinQuestionnaireTitle:
          body.joinQuestionnaireTitle !== undefined
            ? cleanString(body.joinQuestionnaireTitle, 140)
            : undefined,
        joinQuestionnaireIntro:
          body.joinQuestionnaireIntro !== undefined
            ? cleanString(body.joinQuestionnaireIntro, 400)
            : undefined,
        joinQuestionnaireQuestions: Array.isArray(body.joinQuestionnaireQuestions)
          ? body.joinQuestionnaireQuestions
              .slice(0, 30)
              .map((q: any, idx: number) => {
                const rawType = String(q?.type || 'text');
                const type =
                  rawType === 'textarea' || rawType === 'select' || rawType === 'checkbox'
                    ? rawType
                    : 'text';
                const options = Array.isArray(q?.options)
                  ? q.options
                      .map((opt: any) => cleanString(opt, 120))
                      .filter(Boolean)
                      .slice(0, 20)
                  : [];
                return {
                  id: cleanString(q?.id, 60) || `q_${idx + 1}`,
                  label: cleanString(q?.label, 200),
                  type,
                  placeholder: cleanString(q?.placeholder, 160),
                  options: options.length > 0 ? options : undefined,
                  required: Boolean(q?.required),
                  active: q?.active !== false,
                };
              })
              .filter((q: any) => q.label)
          : undefined,
        introEnabled: Boolean(body.introEnabled),
        introTitle: cleanString(body.introTitle, 120),
        introSubtitle: cleanString(body.introSubtitle, 120),
        introDescription: cleanString(body.introDescription, 400),
        introButtonText: cleanString(body.introButtonText, 80),
        introBottomText: cleanString(body.introBottomText, 120),
        siteHeroBadge: cleanString(body.siteHeroBadge, 100),
        siteHeroTitle: cleanString(body.siteHeroTitle, 180),
        siteHeroSubtitle: cleanString(body.siteHeroSubtitle, 500),
        siteAboutTitle: cleanString(body.siteAboutTitle, 160),
        siteAboutText: cleanString(body.siteAboutText, 1200),
        siteMembersCountLabel: cleanString(body.siteMembersCountLabel, 60),
        sitePillarsTitle: cleanString(body.sitePillarsTitle, 160),
        siteCtaTitle: cleanString(body.siteCtaTitle, 160),
        siteCtaText: cleanString(body.siteCtaText, 400),
        associadoEnabled:
          typeof body.associadoEnabled === 'boolean' ? body.associadoEnabled : undefined,
        associadoBadge:
          body.associadoBadge !== undefined ? cleanString(body.associadoBadge, 80) : undefined,
        associadoTitle:
          body.associadoTitle !== undefined ? cleanString(body.associadoTitle, 160) : undefined,
        associadoIntro:
          body.associadoIntro !== undefined ? cleanString(body.associadoIntro, 1500) : undefined,
        associadoSupplierTitle:
          body.associadoSupplierTitle !== undefined
            ? cleanString(body.associadoSupplierTitle, 140)
            : undefined,
        associadoSupplierText:
          body.associadoSupplierText !== undefined
            ? cleanString(body.associadoSupplierText, 2000)
            : undefined,
        associadoMemberTitle:
          body.associadoMemberTitle !== undefined
            ? cleanString(body.associadoMemberTitle, 140)
            : undefined,
        associadoMemberText:
          body.associadoMemberText !== undefined
            ? cleanString(body.associadoMemberText, 2000)
            : undefined,
        associadoCtaLabel:
          body.associadoCtaLabel !== undefined
            ? cleanString(body.associadoCtaLabel, 80)
            : undefined,
        associadoCtaUrl:
          body.associadoCtaUrl !== undefined
            ? sanitizeExternalUrl(cleanString(body.associadoCtaUrl, 300))
            : undefined,
        founderEnabled:
          typeof body.founderEnabled === 'boolean' ? body.founderEnabled : undefined,
        founderKicker:
          body.founderKicker !== undefined ? cleanString(body.founderKicker, 80) : undefined,
        founderName:
          body.founderName !== undefined ? cleanString(body.founderName, 120) : undefined,
        founderRole:
          body.founderRole !== undefined ? cleanString(body.founderRole, 120) : undefined,
        founderBio:
          body.founderBio !== undefined ? cleanString(body.founderBio, 2500) : undefined,
        founderQuote:
          body.founderQuote !== undefined ? cleanString(body.founderQuote, 400) : undefined,
        founderImage:
          body.founderImage !== undefined ? cleanImageValue(body.founderImage, 195_000) : undefined,
        founderInstagram:
          body.founderInstagram !== undefined ? cleanString(body.founderInstagram, 140) : undefined,
        founderWhatsapp:
          body.founderWhatsapp !== undefined ? cleanString(body.founderWhatsapp, 30) : undefined,
        partnerEnabled:
          typeof body.partnerEnabled === 'boolean' ? body.partnerEnabled : undefined,
        partnerLabel:
          body.partnerLabel !== undefined ? cleanString(body.partnerLabel, 100) : undefined,
        partnerName:
          body.partnerName !== undefined ? cleanString(body.partnerName, 120) : undefined,
        partnerText:
          body.partnerText !== undefined ? cleanString(body.partnerText, 800) : undefined,
        partnerLogo:
          body.partnerLogo !== undefined ? cleanImageValue(body.partnerLogo, 140_000) : undefined,
        partnerUrl:
          body.partnerUrl !== undefined
            ? sanitizeExternalUrl(cleanString(body.partnerUrl, 300))
            : undefined,
        partnerCtaLabel:
          body.partnerCtaLabel !== undefined ? cleanString(body.partnerCtaLabel, 80) : undefined,
        siteFaqEnabled:
          typeof body.siteFaqEnabled === 'boolean' ? body.siteFaqEnabled : undefined,
        siteFaqItems: Array.isArray(body.siteFaqItems)
          ? body.siteFaqItems
              .slice(0, 20)
              .map((item: any, idx: number) => ({
                id: cleanString(item?.id, 60) || `faq_${idx + 1}`,
                question: cleanString(item?.question, 220),
                answer: cleanString(item?.answer, 1500),
                active: item?.active !== false,
              }))
              .filter((item: any) => item.question && item.answer)
          : undefined,
        siteMusicEnabled:
          typeof body.siteMusicEnabled === 'boolean' ? body.siteMusicEnabled : undefined,
        siteMusicUrl:
          body.siteMusicUrl !== undefined
            ? (() => {
                const rawMusic = cleanString(body.siteMusicUrl, 400);
                if (!rawMusic) return '';
                if (/^[A-Za-z0-9_-]{15,80}$/.test(rawMusic)) return rawMusic;
                return sanitizeExternalUrl(rawMusic);
              })()
            : undefined,
        siteManifestoLeftBrandId:
          body.siteManifestoLeftBrandId !== undefined
            ? cleanString(body.siteManifestoLeftBrandId, 100)
            : undefined,
        siteManifestoRightBrandId:
          body.siteManifestoRightBrandId !== undefined
            ? cleanString(body.siteManifestoRightBrandId, 100)
            : undefined,
        siteFooterDescription:
          body.siteFooterDescription !== undefined
            ? cleanString(body.siteFooterDescription, 500)
            : undefined,
        siteFooterEmail:
          body.siteFooterEmail !== undefined ? cleanString(body.siteFooterEmail, 160) : undefined,
        siteFooterCity:
          body.siteFooterCity !== undefined ? cleanString(body.siteFooterCity, 120) : undefined,
        siteFooterFacebookUrl:
          body.siteFooterFacebookUrl !== undefined
            ? sanitizeExternalUrl(cleanString(body.siteFooterFacebookUrl, 300))
            : undefined,
        siteFooterYoutubeUrl:
          body.siteFooterYoutubeUrl !== undefined
            ? sanitizeExternalUrl(cleanString(body.siteFooterYoutubeUrl, 300))
            : undefined,
        siteFooterLinkedinUrl:
          body.siteFooterLinkedinUrl !== undefined
            ? sanitizeExternalUrl(cleanString(body.siteFooterLinkedinUrl, 300))
            : undefined,
        siteFooterTiktokUrl:
          body.siteFooterTiktokUrl !== undefined
            ? (() => {
                const raw = cleanString(body.siteFooterTiktokUrl, 300);
                if (!raw) return '';
                if (/^https?:\/\//i.test(raw) || /tiktok\.com/i.test(raw)) {
                  return sanitizeExternalUrl(raw);
                }
                const handle = raw.replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '');
                return handle ? `https://www.tiktok.com/@${handle}` : '';
              })()
            : undefined,
        showcaseSubtitle: cleanString(body.showcaseSubtitle, 240),
        showcaseJoinLabel: cleanString(body.showcaseJoinLabel, 80),
        footerButtonsEnabled: Boolean(body.footerButtonsEnabled),
        footerBtn1Enabled: Boolean(body.footerBtn1Enabled),
        footerBtn1Label: cleanString(body.footerBtn1Label, 60),
        footerBtn1Image: cleanImageValue(body.footerBtn1Image, 130_000),
        footerBtn2Enabled: Boolean(body.footerBtn2Enabled),
        footerBtn2Label: cleanString(body.footerBtn2Label, 60),
        footerBtn2Image: cleanImageValue(body.footerBtn2Image, 130_000),
        asaasMonthlyPrice: Number.isFinite(Number(body.asaasMonthlyPrice))
          ? Number(body.asaasMonthlyPrice)
          : 49.9,
        asaasToleranceDays: Number.isFinite(Number(body.asaasToleranceDays))
          ? Number(body.asaasToleranceDays)
          : 5,
        asaasEnabled: Boolean(body.asaasEnabled),
        commissionRate:
          body.commissionRate !== undefined && Number.isFinite(Number(body.commissionRate))
            ? roundMoney(Math.min(100, Math.max(0, Number(body.commissionRate))))
            : undefined,
        asaasFee1:
          body.asaasFee1 !== undefined && Number.isFinite(Number(body.asaasFee1))
            ? roundMoney(Math.max(0, Number(body.asaasFee1)))
            : undefined,
        asaasFee2:
          body.asaasFee2 !== undefined && Number.isFinite(Number(body.asaasFee2))
            ? roundMoney(Math.max(0, Number(body.asaasFee2)))
            : undefined,
        commissionBeneficiary:
          body.commissionBeneficiary !== undefined
            ? cleanString(body.commissionBeneficiary, 120)
            : undefined,
        commissionPixKey:
          body.commissionPixKey !== undefined
            ? cleanString(body.commissionPixKey, 160)
            : undefined,
        bioSponsors: Array.isArray(body.bioSponsors)
          ? body.bioSponsors.slice(0, 12).map((slot: any, idx: number) => ({
              id: cleanString(slot?.id, 40) || `sponsor_${idx + 1}`,
              name: cleanString(slot?.name, 80),
              logo: cleanImageValue(slot?.logo, 95_000),
              url: slot?.url ? sanitizeExternalUrl(cleanString(slot?.url, 300)) : '',
              brandId: cleanString(slot?.brandId, 80),
            }))
          : undefined,
        salesPlanLinks:
          body.salesPlanLinks && typeof body.salesPlanLinks === 'object'
            ? {
                comunidade: sanitizeExternalUrl(cleanString(body.salesPlanLinks.comunidade, 400)),
                comunidadeAssociado: sanitizeExternalUrl(
                  cleanString(body.salesPlanLinks.comunidadeAssociado, 400)
                ),
                somenteAssociado: sanitizeExternalUrl(
                  cleanString(body.salesPlanLinks.somenteAssociado, 400)
                ),
                logoDestaque: sanitizeExternalUrl(
                  cleanString(body.salesPlanLinks.logoDestaque, 400)
                ),
                anuncioP: sanitizeExternalUrl(cleanString(body.salesPlanLinks.anuncioP, 400)),
                anuncioM: sanitizeExternalUrl(cleanString(body.salesPlanLinks.anuncioM, 400)),
                anuncioG: sanitizeExternalUrl(cleanString(body.salesPlanLinks.anuncioG, 400)),
              }
            : undefined,
      };

      const payloadToSave = stripUndefined(cleaned);
      const byteSize = Buffer.byteLength(JSON.stringify(payloadToSave), 'utf8');
      if (byteSize > 980_000) {
        return res.status(400).json({
          error:
            'As imagens de configuração juntas passaram do limite gratuito do banco. Remova ou reenvie uma das imagens de fundo para comprimir automaticamente.',
        });
      }

      await setDoc(doc(db, 'configuracoes', 'geral'), payloadToSave, { merge: true });
      return res.json({ settings: cleaned });
    } catch (err) {
      console.error('[admin/settings PUT] error:', err);
      return res.status(500).json({ error: 'Erro ao salvar configurações.' });
    }
  });

  // ===========================================================================
  // ASAAS WEBHOOK ENDPOINT (Prepared for Phase 2 Activation)
  // ===========================================================================

  app.post('/api/webhooks/asaas', async (req, res) => {
    const expectedToken = (process.env.ASAAS_WEBHOOK_TOKEN || '').trim();
    if (!expectedToken) {
      return res.status(503).json({
        error:
          'Webhook do Asaas aguardando ativação (configure ASAAS_WEBHOOK_TOKEN no servidor).',
      });
    }
    const receivedToken = String(req.headers['asaas-access-token'] || '').trim();
    if (!receivedToken || !safeEqualStrings(receivedToken, expectedToken)) {
      return res.status(401).json({ error: 'Token de webhook inválido.' });
    }

    try {
      const event = String(req.body?.event || '');
      const payment = req.body?.payment || {};
      const customerId = cleanString(payment.customer, 120);
      const subscriptionId = cleanString(payment.subscription, 120);
      const invoiceUrl = sanitizeExternalUrl(cleanString(payment.invoiceUrl, 300));

      if (!customerId && !subscriptionId) {
        return res.json({ received: true, ignored: true });
      }

      const membersSnap = await getDocs(collection(db, 'membros'));
      const matched = membersSnap.docs.find((d) => {
        const m = d.data() as MemberRecord;
        return (
          (subscriptionId && m.asaasSubscriptionId === subscriptionId) ||
          (customerId && m.asaasCustomerId === customerId)
        );
      });

      if (!matched) {
        return res.json({ received: true, matched: false });
      }

      const member = matched.data() as MemberRecord;
      const now = Date.now();

      if (event === 'PAYMENT_CONFIRMED' || event === 'PAYMENT_RECEIVED') {
        const rawMember = matched.data() as MemberRecord & { payments?: FinancialPayment[] };
        const existingPayments = Array.isArray(rawMember.payments) ? rawMember.payments : [];
        const asaasPaymentId = cleanString(payment.id, 120);
        const alreadyLogged =
          Boolean(asaasPaymentId) &&
          existingPayments.some((p) => p.asaasPaymentId === asaasPaymentId);
        const paymentValue = Number(payment.value);
        let nextPayments = existingPayments;

        if (!alreadyLogged && Number.isFinite(paymentValue) && paymentValue > 0) {
          const settingsSnap = await getDoc(doc(db, 'configuracoes', 'geral')).catch(() => null);
          const fee1 =
            settingsSnap?.exists() && Number.isFinite(Number(settingsSnap.data()?.asaasFee1))
              ? roundMoney(Math.max(0, Number(settingsSnap.data()?.asaasFee1)))
              : 1.99;
          const fee2 =
            settingsSnap?.exists() && Number.isFinite(Number(settingsSnap.data()?.asaasFee2))
              ? roundMoney(Math.max(0, Number(settingsSnap.data()?.asaasFee2)))
              : 0.99;
          const dateBr = formatIsoOrNowToDateBr(payment.paymentDate || payment.confirmedDate);
          const receivedAt = parseDateBrToUtcMs(dateBr) || now;
          const grossAmount = roundMoney(paymentValue);
          const netAmount = roundMoney(Math.max(0, grossAmount - fee1 - fee2));
          nextPayments = [
            ...existingPayments,
            stripUndefined({
              id: generateId('pay'),
              memberId: matched.id,
              memberName: member.name || '',
              brandName: member.brandName || member.name || '',
              dateBr,
              receivedAt,
              grossAmount,
              asaasFee1: fee1,
              asaasFee2: fee2,
              netAmount,
              paymentMethod: sanitizePaymentMethod(payment.billingType),
              source: 'asaas' as const,
              asaasPaymentId: asaasPaymentId || undefined,
              notes: 'Confirmado automaticamente via Asaas',
              createdAt: now,
              updatedAt: now,
            }),
          ].slice(-240);
        }

        await updateDoc(doc(db, 'membros', matched.id), {
          status: 'ativo',
          subscriptionStatus: 'em_dia',
          asaasInvoiceUrl: invoiceUrl || member.asaasInvoiceUrl || '',
          payments: nextPayments,
          updatedAt: now,
        });
        await syncAllMemberBrandsActive({ ...member, id: matched.id }, true, now);
      } else if (event === 'PAYMENT_OVERDUE') {
        await updateDoc(doc(db, 'membros', matched.id), {
          status: 'inadimplente',
          subscriptionStatus: 'inadimplente',
          asaasInvoiceUrl: invoiceUrl || member.asaasInvoiceUrl || '',
          updatedAt: now,
        });
        await syncAllMemberBrandsActive({ ...member, id: matched.id }, false, now);
      }

      return res.json({ received: true, matched: true });
    } catch (err) {
      console.error('[webhooks/asaas] error:', err);
      return res.status(500).json({ error: 'Erro ao processar webhook Asaas.' });
    }
  });

  // ===========================================================================
  // CONTRACTS (ADMIN TEMPLATE + CRUD + PUBLIC SLUG FILL & SHA-256 SIGNATURE)
  // Stored under eventos_interesses with docId prefix "ctr_" (server-only,
  // zero public Firestore listeners, works immediately with live rules).
  // ===========================================================================

  app.get('/api/public/contracts/:slug', async (req, res) => {
    try {
      const slug = cleanString(req.params.slug, 90).toLowerCase();
      if (!/^[a-z0-9-]{6,90}$/.test(slug)) {
        return res.status(404).json({ error: 'Contrato não encontrado.' });
      }

      const allSnap = await getDocs(collection(db, 'eventos_interesses'));

      const foundDoc = allSnap.docs.find(
        (d) =>
          d.id.startsWith(CONTRACT_DOC_PREFIX) &&
          d.id !== CONTRACT_TEMPLATE_DOC_ID &&
          String((d.data() as Partial<ContractRecord>)?.slug || '').toLowerCase() === slug
      );

      if (!foundDoc) {
        return res.status(404).json({ error: 'Link de contrato não encontrado ou removido.' });
      }

      const contract = upgradeLegacyContractDefaults(foundDoc.data() as ContractRecord);
      let resolvedCheckoutUrl = contract.checkoutUrl
        ? sanitizeExternalUrl(contract.checkoutUrl)
        : '';
      if (!resolvedCheckoutUrl && contract.planKey && contract.planKey !== 'personalizado') {
        const cfgSnap = await getDoc(doc(db, 'configuracoes', 'site')).catch(() => null);
        const salesLinks = (cfgSnap?.data() as Record<string, any> | undefined)?.salesPlanLinks || {};
        const rawLink =
          contract.planKey === 'comunidade_associado'
            ? salesLinks.comunidadeAssociado
            : contract.planKey === 'somente_associado'
              ? salesLinks.somenteAssociado
              : salesLinks.comunidade;
        resolvedCheckoutUrl = sanitizeExternalUrl(cleanString(rawLink, 400));
      }
      return res.json({
        contract: sanitizeContractRecordPublic({
          ...contract,
          ...(resolvedCheckoutUrl ? { checkoutUrl: resolvedCheckoutUrl } : {}),
        }),
        brandLogo: '/easybyz-contract-logo.png',
        brandName: 'EASY BYZ CREATOR',
      });
    } catch (err) {
      console.error('[public/contracts/:slug GET] error:', err);
      return res.status(500).json({ error: 'Erro ao carregar contrato.' });
    }
  });

  const salesContractStartBuckets = new Map<string, number[]>();
  const SALES_PLAN_SERVER_DEFAULTS: Record<
    'comunidade_associado' | 'somente_associado',
    {
      serviceName: string;
      periodicity: ContractPeriodicity;
      periodicityLabel: string;
      monthlyValue: number;
      activationInstructions: string;
      clausesText: string;
      salesLinkField: 'comunidadeAssociado' | 'somenteAssociado';
      slugPrefix: string;
    }
  > = {
    comunidade_associado: {
      serviceName: 'Plano Comunidade + Benefícios de Associado Damas em movimento',
      periodicity: 'anual',
      periodicityLabel: 'ANUAL (COBRANÇA MENSAL RECORRENTE · RENOVAÇÃO AUTOMÁTICA)',
      monthlyValue: 58.8,
      salesLinkField: 'comunidadeAssociado',
      slugPrefix: 'comunidade-associado',
      activationInstructions: [
        'Para ativar o seu acesso completo ao Clube das Membras, publicar sua marca na Vitrine Pública e liberar os benefícios do Projeto Associado Damas, a CONTRATANTE deverá seguir os passos abaixo:',
        '',
        '1. Confirmação de Cadastro e Assinatura: Preencher corretamente todos os dados cadastrais deste contrato e concluir a assinatura eletrônica ao final da página.',
        '',
        '2. Pagamento da Mensalidade: Após concluir a assinatura, finalize o pagamento pelo link seguro do Asaas. Assim que confirmado, a gestão liberará o seu código individual de acesso ao Clube e à rede de benefícios.',
        '',
        '3. Envio da Identidade Visual: Enviar o logotipo da marca em alta resolução (1080×1080, preferencialmente com fundo branco ou claro), descrição dos produtos/serviços, WhatsApp, Instagram e site (se houver).',
        '',
        '4. Prazo de Ativação: A liberação integral ocorre em até 2 dias úteis após a assinatura deste contrato e confirmação do primeiro pagamento.',
      ].join('\n'),
      clausesText: [
        'CLÁUSULA 1 – DO OBJETO (PLANO COMUNIDADE + BENEFÍCIOS DE ASSOCIADO)',
        'O presente contrato tem por objeto a adesão completa da CONTRATANTE ao ecossistema DAMAS EM MOVIMENTO, reunindo: (a) presença oficial da marca na Vitrine Pública, acesso ao Clube das Membras (Vitrine do Dia 24h, diretório interno, grupo oficial e agenda de encontros presenciais); e (b) acesso integral à rede de benefícios, descontos e condições diferenciadas do Projeto Associado Damas.',
        '',
        'CLÁUSULA 2 – REGRAS DO PROJETO ASSOCIADO DAMAS E ACESSO INDIVIDUAL',
        '2.1. O acesso ao Clube das Membras, aos grupos oficiais e à rede de benefícios do Associado Damas é estritamente pessoal e intransferível.',
        '2.2. Os descontos e condições especiais oferecidos pelas marcas parceiras do Associado Damas são válidos enquanto a assinatura da CONTRATANTE estiver ativa e em dia, observadas as regras divulgadas por cada estabelecimento ou profissional parceiro.',
        '',
        'CLÁUSULA 3 – VIGÊNCIA ANUAL, VALORES E RENOVAÇÃO AUTOMÁTICA',
        '3.1. O presente contrato possui vigência anual de 12 (doze) meses, com cobrança mensal recorrente no valor indicado no Quadro 03, expresso em moeda corrente nacional (Real - R$).',
        '3.2. Ao término do ciclo de 12 (doze) meses, o contrato será renovado automaticamente por igual período anual, salvo manifestação expressa de não renovação enviada à gestão com antecedência mínima de 30 (trinta) dias antes da data de renovação.',
        '3.3. O não pagamento da parcela até a data de vencimento poderá ocasionar a suspensão temporária da marca na Vitrine Pública, do acesso ao Clube e do usufruto dos benefícios do Associado Damas até a regularização.',
        '3.4. Em caso de atraso superior ao prazo de tolerância, poderão incidir multa moratória de 2% sobre o valor em atraso e juros de mora de 1% ao mês.',
        '',
        'CLÁUSULA 4 – POLÍTICA DE ARREPENDIMENTO E CANCELAMENTO',
        '4.1. A CONTRATANTE possui direito de arrependimento integral no prazo de 7 (sete) dias corridos contados da contratação inicial.',
        '4.2. Após o prazo de 7 (sete) dias, não há reembolso de parcelas já pagas. Por se tratar de adesão com condição diferenciada de contrato anual, o pedido de cancelamento antecipado deverá ser formalizado junto à gestão antes do próximo vencimento, sujeitando-se às condições vigentes de encerramento do ciclo anual.',
        '',
        'CLÁUSULA 5 – CONDUTA, ÉTICA E RESPONSABILIDADE PELOS SERVIÇOS',
        '5.1. Cada empreendedora é integralmente responsável pela veracidade das informações publicadas em seu perfil, pelos preços praticados, pela qualidade de seus produtos/serviços e pelas negociações realizadas diretamente com clientes ou colegas.',
        '5.2. A CONTRATADA atua como facilitadora de conexões, vitrine digital e curadoria da rede Associado Damas, não intermediando pagamentos nem respondendo solidariamente pela prestação direta de serviços entre parceiras e clientes finais.',
        '',
        'CLÁUSULA 6 – PRIVACIDADE E USO DE IMAGEM DA MARCA',
        'A CONTRATANTE autoriza a exibição pública do nome da marca, logotipo, descrição, cidade, Instagram, site e WhatsApp comercial na Vitrine Pública, Site Institucional e materiais de divulgação da comunidade enquanto mantiver o contrato ativo.',
        '',
        'CLÁUSULA 7 – FORO',
        'Fica eleito o foro da comarca da sede da CONTRATADA para dirimir quaisquer dúvidas ou controvérsias oriundas deste instrumento, com renúncia expressa a qualquer outro.',
      ].join('\n'),
    },
    somente_associado: {
      serviceName: 'Plano Associado Damas (Rede de Benefícios)',
      periodicity: 'mensal',
      periodicityLabel: 'MENSAL (ASSINATURA RECORRENTE)',
      monthlyValue: 36.9,
      salesLinkField: 'somenteAssociado',
      slugPrefix: 'associado-damas',
      activationInstructions: [
        'Para ativar o seu acesso à rede de descontos e benefícios do Projeto Associado Damas, a CONTRATANTE deverá seguir os passos abaixo:',
        '',
        '1. Confirmação de Cadastro e Assinatura: Preencher seus dados pessoais neste contrato e concluir a assinatura eletrônica ao final da página.',
        '',
        '2. Pagamento da Assinatura Mensal: Após concluir a assinatura, finalize o pagamento pelo link seguro do Asaas conforme o Quadro 03.',
        '',
        '3. Liberação dos Benefícios: Após a confirmação do pagamento, a gestão liberará em até 1 dia útil a sua confirmação de Associada ativa e o link de acesso ao Catálogo de Benefícios Associado Damas.',
      ].join('\n'),
      clausesText: [
        'CLÁUSULA 1 – DO OBJETO (PLANO ASSOCIADO)',
        '1.1. O presente instrumento tem por objeto a adesão da CONTRATANTE exclusivamente à rede de benefícios e vantagens do Projeto Associado Damas, integrante do ecossistema DAMAS EM MOVIMENTO.',
        '1.2. Este plano confere acesso ao catálogo de descontos, condições diferenciadas e ações especiais junto às marcas e profissionais parceiros credenciados, não contemplando cadastro de marca na Vitrine Pública, divulgação na Vitrine do Dia 24h ou participação no grupo comercial de empreendedoras (exclusivos do plano Comunidade + Benefícios de Associado).',
        '',
        'CLÁUSULA 2 – USO PESSOAL DOS BENEFÍCIOS',
        '2.1. A condição de Associada é pessoal e intransferível, podendo ser exigida comprovação de assinatura ativa no momento da utilização dos benefícios junto às parceiras.',
        '2.2. Os descontos e condições especiais seguem as regras informadas por cada parceira participante e podem ser atualizados conforme a curadoria da rede.',
        '',
        'CLÁUSULA 3 – ASSINATURA MENSAL RECORRENTE E VENCIMENTO',
        '3.1. A presente adesão opera sob regime de assinatura mensal recorrente, sem fidelidade anual, no valor indicado no Quadro 03, expresso em moeda corrente nacional (Real - R$).',
        '3.2. O não pagamento da mensalidade até a data de vencimento suspenderá automaticamente o direito ao uso dos benefícios da rede até a regularização.',
        '',
        'CLÁUSULA 4 – ARREPENDIMENTO E CANCELAMENTO SIMPLIFICADO',
        '4.1. A CONTRATANTE possui direito de arrependimento integral no prazo de 7 (sete) dias corridos contados da adesão inicial.',
        '4.2. Após esse prazo, a assinatura poderá ser cancelada a qualquer momento, sem multa rescisória, mediante solicitação à gestão com antecedência mínima de 5 (cinco) dias antes do próximo vencimento. Não há reembolso proporcional de mensalidades já pagas referentes ao ciclo em curso.',
        '',
        'CLÁUSULA 5 – RESPONSABILIDADE DAS PARCEIRAS',
        'A CONTRATADA realiza a curadoria e divulgação da rede Associado Damas, sendo cada empresa ou profissional parceira integralmente responsável pela entrega, garantia, preços e qualidade dos produtos ou serviços adquiridos pela CONTRATANTE.',
        '',
        'CLÁUSULA 6 – PRIVACIDADE DE DADOS',
        'Os dados cadastrais informados neste contrato serão utilizados exclusivamente para controle de assinatura, validação da condição de Associada ativa e comunicação de novidades e benefícios da rede.',
        '',
        'CLÁUSULA 7 – FORO',
        'Fica eleito o foro da comarca da sede da CONTRATADA para dirimir quaisquer dúvidas ou controvérsias oriundas deste instrumento, com renúncia expressa a qualquer outro.',
      ].join('\n'),
    },
  };

  app.post('/api/public/contracts/start-from-sales', async (req, res) => {
    try {
      const ip = extractClientIp(req);
      const now = Date.now();
      const windowMs = 10 * 60 * 1000;
      const history = (salesContractStartBuckets.get(ip) || []).filter((ts) => now - ts < windowMs);
      if (history.length >= 10) {
        return res.status(429).json({
          error: 'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.',
        });
      }
      history.push(now);
      salesContractStartBuckets.set(ip, history);

      const rawPlanKey = String(req.body?.planKey || '').trim().toLowerCase();
      if (rawPlanKey !== 'comunidade_associado' && rawPlanKey !== 'somente_associado') {
        return res.status(400).json({ error: 'Plano inválido selecionado.' });
      }
      const planKey = rawPlanKey as 'comunidade_associado' | 'somente_associado';
      const preset = SALES_PLAN_SERVER_DEFAULTS[planKey];

      const [template, cfgSnap] = await Promise.all([
        getContractTemplateFromDb(),
        getDoc(doc(db, 'configuracoes', 'site')).catch(() => null),
      ]);

      const salesLinks = (cfgSnap?.data() as Record<string, any> | undefined)?.salesPlanLinks || {};
      const checkoutUrl = sanitizeExternalUrl(cleanString(salesLinks[preset.salesLinkField], 400));

      const todayParts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Sao_Paulo',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).formatToParts(new Date(now));
      const dayNum = Math.min(28, Math.max(1, Number(todayParts.find((p) => p.type === 'day')?.value || '10')));
      const firstDueDateBr = `${todayParts.find((p) => p.type === 'day')?.value || '10'}/${
        todayParts.find((p) => p.type === 'month')?.value || '01'
      }/${todayParts.find((p) => p.type === 'year')?.value || '2026'}`;

      const id = generateId('ctr');
      const slug = buildContractSlug(preset.slugPrefix);
      const customPlanClauses = (template.planClauses?.[planKey] || '').trim();

      const contract: ContractRecord = stripUndefined({
        id,
        slug,
        status: 'aguardando_assinatura' as const,
        origin: 'sales_page' as const,
        checkoutUrl: checkoutUrl || undefined,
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
        planKey,
        includeExtraBrand: false,
        serviceName: preset.serviceName,
        periodicity: preset.periodicity,
        periodicityLabel: preset.periodicityLabel,
        monthlyValue: preset.monthlyValue,
        setupFee: 0,
        billingDay: dayNum,
        firstDueDateBr,
        activationInstructions: preset.activationInstructions,
        clausesText: customPlanClauses || preset.clausesText,
        asaasSyncStatus: 'pendente' as const,
        adminNotes: 'Iniciado pela página /querofazerparte',
        createdAt: now,
        updatedAt: now,
      });

      await setDoc(doc(db, 'eventos_interesses', `${CONTRACT_DOC_PREFIX}${id}`), contract);
      return res.status(201).json({
        slug,
        contract: sanitizeContractRecordPublic(contract),
      });
    } catch (err) {
      console.error('[public/contracts/start-from-sales POST] error:', err);
      return res.status(500).json({ error: 'Erro ao preparar o contrato do plano selecionado.' });
    }
  });

  app.post('/api/public/contracts/:slug/sign', async (req, res) => {
    try {
      const slug = cleanString(req.params.slug, 90).toLowerCase();
      if (!/^[a-z0-9-]{6,90}$/.test(slug)) {
        return res.status(404).json({ error: 'Contrato não encontrado.' });
      }

      const allSnap = await getDocs(collection(db, 'eventos_interesses'));
      const foundDoc = allSnap.docs.find(
        (d) =>
          d.id.startsWith(CONTRACT_DOC_PREFIX) &&
          d.id !== CONTRACT_TEMPLATE_DOC_ID &&
          String((d.data() as Partial<ContractRecord>)?.slug || '').toLowerCase() === slug
      );

      if (!foundDoc) {
        return res.status(404).json({ error: 'Contrato não encontrado.' });
      }

      const existing = upgradeLegacyContractDefaults(foundDoc.data() as ContractRecord);
      if (existing.status === 'assinado') {
        return res.status(409).json({
          error: 'Este contrato já foi assinado eletronicamente e está travado contra alterações.',
        });
      }
      if (existing.status === 'cancelado') {
        return res.status(409).json({
          error: 'Este contrato foi cancelado pela gestão e não aceita novas assinaturas.',
        });
      }

      const body = req.body || {};
      const clientName = cleanString(body.clientName || existing.clientName, 140);
      const clientTradeName = cleanString(body.clientTradeName ?? existing.clientTradeName, 140);
      const clientCpfCnpj = cleanString(body.clientCpfCnpj || existing.clientCpfCnpj, 32);
      const clientBirthDate = cleanString(body.clientBirthDate ?? existing.clientBirthDate, 20);
      const clientEmail = cleanString(body.clientEmail || existing.clientEmail, 160);
      const clientWhatsapp = cleanString(body.clientWhatsapp || existing.clientWhatsapp, 30);
      const clientAddress = cleanString(body.clientAddress || existing.clientAddress, 240);
      const signedName = cleanString(body.signedName || clientName, 140);
      const rawSignatureImage = typeof body.signatureImage === 'string' ? body.signatureImage.trim() : '';
      const signatureMode: 'drawn' | 'typed' = rawSignatureImage ? 'drawn' : 'typed';
      const acceptedTerms = body.acceptedTerms === true;

      if (rawSignatureImage) {
        const validDataUrl = /^data:image\/(png|webp);base64,[A-Za-z0-9+/=]+$/.test(rawSignatureImage);
        if (!validDataUrl || rawSignatureImage.length > 180000) {
          return res.status(400).json({
            error: 'Imagem de assinatura inválida ou muito grande. Tente assinar novamente.',
          });
        }
      }

      if (!clientName || clientName.length < 3) {
        return res.status(400).json({ error: 'Informe seu nome completo ou razão social.' });
      }
      const cpfDigits = clientCpfCnpj.replace(/\D/g, '');
      if (cpfDigits.length !== 11 && cpfDigits.length !== 14) {
        return res.status(400).json({ error: 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.' });
      }
      if (!clientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) {
        return res.status(400).json({ error: 'Informe um e-mail válido.' });
      }
      if (!clientWhatsapp || normalizePhoneBR(clientWhatsapp).length < 10) {
        return res.status(400).json({ error: 'Informe um WhatsApp válido com DDD.' });
      }
      if (!clientAddress || clientAddress.length < 6) {
        return res.status(400).json({ error: 'Informe seu endereço completo com CEP.' });
      }
      if (clientBirthDate && !/^\d{2}\/\d{2}\/\d{4}$/.test(clientBirthDate)) {
        return res.status(400).json({ error: 'Data de nascimento deve estar no formato DD/MM/AAAA.' });
      }
      if (!acceptedTerms) {
        return res.status(400).json({ error: 'Marque a caixa declarando que leu e aceita todas as cláusulas.' });
      }
      if (!signedName || signedName.length < 3) {
        return res.status(400).json({ error: 'Informe seu nome completo para concluir a assinatura eletrônica.' });
      }

      const now = Date.now();
      const signedAtBr = formatBrasiliaTimestamp(now);
      const ipAddress = extractClientIp(req);
      const userAgent = cleanString(String(req.headers['user-agent'] || ''), 240);
      const signatureImageSha256 = rawSignatureImage
        ? crypto.createHash('sha256').update(rawSignatureImage).digest('hex').toUpperCase()
        : undefined;

      const canonicalPayload = JSON.stringify({
        id: existing.id,
        slug: existing.slug,
        title: existing.title,
        contractorName: existing.contractorName,
        contractorBrand: existing.contractorBrand,
        clientName,
        clientTradeName,
        clientCpfCnpj,
        clientBirthDate,
        clientEmail,
        clientWhatsapp,
        clientAddress,
        serviceName: existing.serviceName,
        periodicity: existing.periodicity,
        periodicityLabel: existing.periodicityLabel,
        monthlyValue: existing.monthlyValue,
        setupFee: existing.setupFee,
        billingDay: existing.billingDay,
        firstDueDateBr: existing.firstDueDateBr,
        clausesText: existing.clausesText,
        signedName,
        signatureMode,
        signatureImageSha256,
        signedAt: now,
        ipAddress,
      });

      const fullSha256 = crypto.createHash('sha256').update(canonicalPayload).digest('hex').toUpperCase();
      const shortHash = `DEM-SHA256-${fullSha256.slice(0, 12)}`;

      const signatureReceipt: ContractSignatureReceipt = {
        hash: shortHash,
        fullSha256,
        signedAt: now,
        signedAtBr,
        ipAddress,
        userAgent,
        validationNotice: 'MP 2.200-2/2001 · Assinatura Eletrônica com Carimbo de Tempo e Hash SHA-256',
      };

      const updated: ContractRecord = stripUndefined({
        ...existing,
        status: 'assinado' as const,
        clientName,
        clientTradeName,
        clientCpfCnpj,
        clientBirthDate,
        clientEmail,
        clientWhatsapp,
        clientAddress,
        signedName,
        signatureImage: rawSignatureImage || undefined,
        signatureMode,
        acceptedTerms: true,
        signatureReceipt,
        asaasSyncStatus: existing.asaasSyncStatus === 'sincronizado' ? 'sincronizado' : 'pronto',
        updatedAt: now,
      });

      await setDoc(doc(db, 'eventos_interesses', foundDoc.id), updated);

      // Keep linked member's email & address synced when present (ready for Asaas Phase 2 & Excel export)
      if (existing.memberId) {
        await updateDoc(doc(db, 'membros', existing.memberId), {
          email: clientEmail,
          address: clientAddress,
          updatedAt: now,
        }).catch(() => undefined);
      }

      let resolvedCheckoutUrl = updated.checkoutUrl
        ? sanitizeExternalUrl(updated.checkoutUrl)
        : '';
      if (!resolvedCheckoutUrl && updated.planKey && updated.planKey !== 'personalizado') {
        const cfgSnap = await getDoc(doc(db, 'configuracoes', 'site')).catch(() => null);
        const salesLinks = (cfgSnap?.data() as Record<string, any> | undefined)?.salesPlanLinks || {};
        const rawLink =
          updated.planKey === 'comunidade_associado'
            ? salesLinks.comunidadeAssociado
            : updated.planKey === 'somente_associado'
              ? salesLinks.somenteAssociado
              : salesLinks.comunidade;
        resolvedCheckoutUrl = sanitizeExternalUrl(cleanString(rawLink, 400));
      }

      return res.json({
        contract: sanitizeContractRecordPublic({
          ...updated,
          ...(resolvedCheckoutUrl ? { checkoutUrl: resolvedCheckoutUrl } : {}),
        }),
      });
    } catch (err) {
      console.error('[public/contracts/:slug/sign POST] error:', err);
      return res.status(500).json({ error: 'Erro ao registrar assinatura eletrônica.' });
    }
  });

  app.get('/api/admin/contracts', requireAdmin, async (_req, res) => {
    try {
      const [template, allSnap] = await Promise.all([
        getContractTemplateFromDb(),
        getDocs(collection(db, 'eventos_interesses')),
      ]);

      const contracts: ContractRecord[] = allSnap.docs
        .filter((d) => d.id.startsWith(CONTRACT_DOC_PREFIX) && d.id !== CONTRACT_TEMPLATE_DOC_ID)
        .map((d) => upgradeLegacyContractDefaults(d.data() as ContractRecord))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      return res.json({ template, contracts });
    } catch (err) {
      console.error('[admin/contracts GET] error:', err);
      return res.status(500).json({ error: 'Erro ao carregar contratos.' });
    }
  });

  app.put('/api/admin/contracts/template', requireAdmin, async (req, res) => {
    try {
      const body = req.body || {};
      const current = await getContractTemplateFromDb();
      const monthlyRaw = Number(body.defaultMonthlyValue);
      const setupRaw = Number(body.defaultSetupFee);
      const dayRaw = Number(body.defaultBillingDay);

      const nextTemplate: ContractTemplate = stripUndefined({
        title: cleanString(body.title ?? current.title, 200) || DEFAULT_CONTRACT_TEMPLATE.title,
        contractorName: cleanString(body.contractorName ?? current.contractorName, 140),
        contractorBrand: cleanString(body.contractorBrand ?? current.contractorBrand, 140),
        contractorDocument: cleanString(body.contractorDocument ?? current.contractorDocument, 40),
        contractorAddress: cleanString(body.contractorAddress ?? current.contractorAddress, 220),
        contractorContact: cleanString(body.contractorContact ?? current.contractorContact, 160),
        defaultServiceName: cleanString(body.defaultServiceName ?? current.defaultServiceName, 180),
        defaultPeriodicity: sanitizeContractPeriodicity(body.defaultPeriodicity ?? current.defaultPeriodicity),
        defaultPeriodicityLabel: cleanString(body.defaultPeriodicityLabel ?? current.defaultPeriodicityLabel, 80),
        defaultMonthlyValue: Number.isFinite(monthlyRaw) && monthlyRaw >= 0 ? roundMoney(monthlyRaw) : current.defaultMonthlyValue,
        defaultSetupFee: Number.isFinite(setupRaw) && setupRaw >= 0 ? roundMoney(setupRaw) : current.defaultSetupFee,
        defaultBillingDay: Number.isFinite(dayRaw) ? Math.min(28, Math.max(1, Math.round(dayRaw))) : current.defaultBillingDay,
        activationInstructions: cleanString(body.activationInstructions ?? current.activationInstructions, 8000),
        clausesText: cleanString(body.clausesText ?? current.clausesText, 30000),
        planClauses:
          body.planClauses !== undefined
            ? sanitizePlanClauses(body.planClauses)
            : current.planClauses,
        updatedAt: Date.now(),
      });

      await setDoc(doc(db, 'eventos_interesses', CONTRACT_TEMPLATE_DOC_ID), nextTemplate);
      return res.json({ template: nextTemplate });
    } catch (err) {
      console.error('[admin/contracts/template PUT] error:', err);
      return res.status(500).json({ error: 'Erro ao salvar modelo padrão do contrato.' });
    }
  });

  app.post('/api/admin/contracts', requireAdmin, async (req, res) => {
    try {
      const body = req.body || {};
      const template = await getContractTemplateFromDb();
      const clientName = cleanString(body.clientName, 140);
      if (!clientName) {
        return res.status(400).json({ error: 'Informe o nome da cliente / contratante.' });
      }

      const monthlyRaw = Number(body.monthlyValue);
      const setupRaw = Number(body.setupFee);
      const dayRaw = Number(body.billingDay);
      const extraCountRaw = Number(body.extraBrandCount);
      const extraValRaw = Number(body.extraBrandMonthlyValue);
      const includeExtraBrand = Boolean(body.includeExtraBrand);
      const now = Date.now();
      const id = generateId('ctr');
      const slug = buildContractSlug(clientName);

      const contract: ContractRecord = stripUndefined({
        id,
        slug,
        status: 'aguardando_assinatura' as const,
        title: cleanString(body.title, 200) || template.title,
        contractorName: cleanString(body.contractorName, 140) || template.contractorName,
        contractorBrand: cleanString(body.contractorBrand, 140) || template.contractorBrand,
        contractorDocument: cleanString(body.contractorDocument ?? template.contractorDocument, 40),
        contractorAddress: cleanString(body.contractorAddress, 220) || template.contractorAddress,
        contractorContact: cleanString(body.contractorContact ?? template.contractorContact, 160),
        clientName,
        clientTradeName: cleanString(body.clientTradeName, 140),
        clientCpfCnpj: cleanString(body.clientCpfCnpj, 32),
        clientBirthDate: cleanString(body.clientBirthDate, 20),
        clientEmail: cleanString(body.clientEmail, 160),
        clientWhatsapp: cleanString(body.clientWhatsapp, 30),
        clientAddress: cleanString(body.clientAddress, 240),
        planKey: sanitizeContractPlanKey(body.planKey),
        includeExtraBrand,
        extraBrandCount: includeExtraBrand
          ? Number.isFinite(extraCountRaw)
            ? Math.min(10, Math.max(1, Math.round(extraCountRaw)))
            : 1
          : undefined,
        extraBrandMonthlyValue: includeExtraBrand
          ? Number.isFinite(extraValRaw) && extraValRaw >= 0
            ? roundMoney(extraValRaw)
            : 0
          : undefined,
        extraBrandNotes: includeExtraBrand
          ? cleanString(body.extraBrandNotes, 200) || undefined
          : undefined,
        serviceName: cleanString(body.serviceName, 180) || template.defaultServiceName,
        periodicity: sanitizeContractPeriodicity(body.periodicity || template.defaultPeriodicity),
        periodicityLabel: cleanString(body.periodicityLabel, 80) || template.defaultPeriodicityLabel,
        monthlyValue: Number.isFinite(monthlyRaw) && monthlyRaw >= 0 ? roundMoney(monthlyRaw) : template.defaultMonthlyValue,
        setupFee: Number.isFinite(setupRaw) && setupRaw >= 0 ? roundMoney(setupRaw) : template.defaultSetupFee,
        billingDay: Number.isFinite(dayRaw) ? Math.min(28, Math.max(1, Math.round(dayRaw))) : template.defaultBillingDay,
        firstDueDateBr: cleanString(body.firstDueDateBr, 20),
        activationInstructions:
          typeof body.activationInstructions === 'string'
            ? cleanString(body.activationInstructions, 8000)
            : template.activationInstructions,
        clausesText:
          typeof body.clausesText === 'string' && body.clausesText.trim()
            ? cleanString(body.clausesText, 30000)
            : template.clausesText,
        memberId: cleanString(body.memberId, 120) || undefined,
        asaasSyncStatus: 'pendente' as const,
        adminNotes: cleanString(body.adminNotes, 500) || undefined,
        createdAt: now,
        updatedAt: now,
      });

      await setDoc(doc(db, 'eventos_interesses', `${CONTRACT_DOC_PREFIX}${id}`), contract);
      return res.status(201).json({ contract });
    } catch (err) {
      console.error('[admin/contracts POST] error:', err);
      return res.status(500).json({ error: 'Erro ao criar contrato.' });
    }
  });

  app.post('/api/admin/contracts/:id/convert-to-member', requireAdmin, async (req, res) => {
    try {
      const contractId = cleanString(req.params.id, 120);
      const docId = contractId.startsWith(CONTRACT_DOC_PREFIX)
        ? contractId
        : `${CONTRACT_DOC_PREFIX}${contractId}`;
      const contractRef = doc(db, 'eventos_interesses', docId);
      const contractSnap = await getDoc(contractRef);
      if (!contractSnap.exists()) {
        return res.status(404).json({ error: 'Contrato não encontrado.' });
      }

      const contract = contractSnap.data() as ContractRecord;
      const clientName = cleanString(contract.clientName, 120);
      const whatsappRaw = cleanString(contract.clientWhatsapp, 30);
      const whatsappNormalized = normalizePhoneBR(whatsappRaw);

      if (!clientName || whatsappNormalized.length < 10) {
        return res.status(400).json({
          error: 'O contrato precisa ter o nome e WhatsApp da contratante preenchidos antes de gerar o acesso.',
        });
      }

      const [membersSnap, categoriesSnap] = await Promise.all([
        getDocs(collection(db, 'membros')),
        getDocs(collection(db, 'categorias')),
      ]);

      const existingMemberDoc = membersSnap.docs.find((d) => {
        const m = d.data() as MemberRecord;
        return (
          (contract.memberId && d.id === contract.memberId) ||
          normalizePhoneBR(m.whatsappNormalized || m.whatsapp || '') === whatsappNormalized
        );
      });

      const now = Date.now();
      if (existingMemberDoc) {
        const existingMember = {
          ...(existingMemberDoc.data() as MemberRecord),
          id: existingMemberDoc.id,
        };
        const linkedContract: ContractRecord = stripUndefined({
          ...contract,
          memberId: existingMember.id,
          updatedAt: now,
        });
        await setDoc(contractRef, linkedContract);
        return res.json({
          member: existingMember,
          contract: linkedContract,
          alreadyExisted: true,
        });
      }

      const firstCategoryDoc = categoriesSnap.docs[0];
      const defaultCategoryId = firstCategoryDoc?.id || 'geral';
      const defaultCategoryName =
        cleanString((firstCategoryDoc?.data() as Record<string, any> | undefined)?.title, 80) ||
        'Geral';

      const memberId = generateId('mem');
      const brandId = generateId('brd');
      const accessCode = generateAccessCode();
      const brandName = cleanString(contract.clientTradeName, 120) || clientName;
      const isAssociadoOnly = contract.planKey === 'somente_associado';

      const member: MemberRecord = stripUndefined({
        id: memberId,
        name: clientName,
        whatsapp: whatsappRaw,
        whatsappNormalized,
        email: cleanString(contract.clientEmail, 160) || undefined,
        address: cleanString(contract.clientAddress, 240) || undefined,
        accessCode,
        status: 'ativo' as const,
        subscriptionStatus: 'em_dia' as const,
        brandId,
        brandIds: [brandId],
        brandName,
        notes: `Criada via contrato (${contract.serviceName})`,
        joinedAt: now,
        updatedAt: now,
      });

      const brand: BrandProfile = {
        id: brandId,
        memberId,
        brandName,
        ownerName: clientName,
        categoryId: defaultCategoryId,
        categoryName: defaultCategoryName,
        bio: '',
        keywords: [],
        servicesSummary: '',
        city: 'Cabreúva - SP',
        serviceMode: 'ambos',
        whatsapp: whatsappRaw,
        instagram: '',
        website: '',
        logo: '',
        active: !isAssociadoOnly,
        featured: false,
        createdAt: now,
        updatedAt: now,
      };

      const linkedContract: ContractRecord = stripUndefined({
        ...contract,
        memberId,
        updatedAt: now,
      });

      await Promise.all([
        setDoc(doc(db, 'membros', memberId), member),
        setDoc(doc(db, 'marcas', brandId), brand),
        setDoc(contractRef, linkedContract),
      ]);

      return res.status(201).json({
        member,
        brand,
        contract: linkedContract,
        alreadyExisted: false,
      });
    } catch (err) {
      console.error('[admin/contracts/:id/convert-to-member POST] error:', err);
      return res.status(500).json({ error: 'Erro ao cadastrar membra e gerar código de acesso.' });
    }
  });

  app.patch('/api/admin/contracts/:id', requireAdmin, async (req, res) => {
    try {
      const contractId = cleanString(req.params.id, 120);
      const docId = contractId.startsWith(CONTRACT_DOC_PREFIX)
        ? contractId
        : `${CONTRACT_DOC_PREFIX}${contractId}`;
      const ref = doc(db, 'eventos_interesses', docId);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        return res.status(404).json({ error: 'Contrato não encontrado.' });
      }

      const existing = snap.data() as ContractRecord;
      const body = req.body || {};
      const now = Date.now();

      // Signed contracts cannot have their legal terms or client signature altered — only adminNotes/memberId/status cancel
      if (existing.status === 'assinado') {
        const nextStatus: ContractStatus =
          body.status === 'cancelado' ? 'cancelado' : 'assinado';
        const updatedSigned: ContractRecord = stripUndefined({
          ...existing,
          status: nextStatus,
          memberId: body.memberId !== undefined ? cleanString(body.memberId, 120) || undefined : existing.memberId,
          adminNotes: body.adminNotes !== undefined ? cleanString(body.adminNotes, 500) || undefined : existing.adminNotes,
          updatedAt: now,
        });
        await setDoc(ref, updatedSigned);
        return res.json({ contract: updatedSigned });
      }

      const monthlyRaw = body.monthlyValue !== undefined ? Number(body.monthlyValue) : existing.monthlyValue;
      const setupRaw = body.setupFee !== undefined ? Number(body.setupFee) : existing.setupFee;
      const dayRaw = body.billingDay !== undefined ? Number(body.billingDay) : existing.billingDay;
      const includeExtraBrand =
        body.includeExtraBrand !== undefined
          ? Boolean(body.includeExtraBrand)
          : Boolean(existing.includeExtraBrand);
      const extraCountRaw =
        body.extraBrandCount !== undefined ? Number(body.extraBrandCount) : existing.extraBrandCount;
      const extraValRaw =
        body.extraBrandMonthlyValue !== undefined
          ? Number(body.extraBrandMonthlyValue)
          : existing.extraBrandMonthlyValue;
      const allowedStatus: ContractStatus =
        body.status === 'cancelado' || body.status === 'aguardando_assinatura'
          ? body.status
          : existing.status;

      const updated: ContractRecord = stripUndefined({
        ...existing,
        status: allowedStatus,
        title: body.title !== undefined ? cleanString(body.title, 200) || existing.title : existing.title,
        contractorName: body.contractorName !== undefined ? cleanString(body.contractorName, 140) : existing.contractorName,
        contractorBrand: body.contractorBrand !== undefined ? cleanString(body.contractorBrand, 140) : existing.contractorBrand,
        contractorDocument: body.contractorDocument !== undefined ? cleanString(body.contractorDocument, 40) : existing.contractorDocument,
        contractorAddress: body.contractorAddress !== undefined ? cleanString(body.contractorAddress, 220) : existing.contractorAddress,
        contractorContact: body.contractorContact !== undefined ? cleanString(body.contractorContact, 160) : existing.contractorContact,
        clientName: body.clientName !== undefined ? cleanString(body.clientName, 140) || existing.clientName : existing.clientName,
        clientTradeName: body.clientTradeName !== undefined ? cleanString(body.clientTradeName, 140) : existing.clientTradeName,
        clientCpfCnpj: body.clientCpfCnpj !== undefined ? cleanString(body.clientCpfCnpj, 32) : existing.clientCpfCnpj,
        clientBirthDate: body.clientBirthDate !== undefined ? cleanString(body.clientBirthDate, 20) : existing.clientBirthDate,
        clientEmail: body.clientEmail !== undefined ? cleanString(body.clientEmail, 160) : existing.clientEmail,
        clientWhatsapp: body.clientWhatsapp !== undefined ? cleanString(body.clientWhatsapp, 30) : existing.clientWhatsapp,
        clientAddress: body.clientAddress !== undefined ? cleanString(body.clientAddress, 240) : existing.clientAddress,
        planKey: body.planKey !== undefined ? sanitizeContractPlanKey(body.planKey) : existing.planKey,
        includeExtraBrand,
        extraBrandCount: includeExtraBrand
          ? Number.isFinite(extraCountRaw)
            ? Math.min(10, Math.max(1, Math.round(extraCountRaw as number)))
            : 1
          : undefined,
        extraBrandMonthlyValue: includeExtraBrand
          ? Number.isFinite(extraValRaw) && (extraValRaw as number) >= 0
            ? roundMoney(extraValRaw as number)
            : 0
          : undefined,
        extraBrandNotes: includeExtraBrand
          ? body.extraBrandNotes !== undefined
            ? cleanString(body.extraBrandNotes, 200) || undefined
            : existing.extraBrandNotes
          : undefined,
        serviceName: body.serviceName !== undefined ? cleanString(body.serviceName, 180) : existing.serviceName,
        periodicity: body.periodicity !== undefined ? sanitizeContractPeriodicity(body.periodicity) : existing.periodicity,
        periodicityLabel: body.periodicityLabel !== undefined ? cleanString(body.periodicityLabel, 80) : existing.periodicityLabel,
        monthlyValue: Number.isFinite(monthlyRaw) && monthlyRaw >= 0 ? roundMoney(monthlyRaw) : existing.monthlyValue,
        setupFee: Number.isFinite(setupRaw) && setupRaw >= 0 ? roundMoney(setupRaw) : existing.setupFee,
        billingDay: Number.isFinite(dayRaw) ? Math.min(28, Math.max(1, Math.round(dayRaw))) : existing.billingDay,
        firstDueDateBr: body.firstDueDateBr !== undefined ? cleanString(body.firstDueDateBr, 20) : existing.firstDueDateBr,
        activationInstructions:
          body.activationInstructions !== undefined
            ? cleanString(body.activationInstructions, 8000)
            : existing.activationInstructions,
        clausesText:
          body.clausesText !== undefined ? cleanString(body.clausesText, 30000) : existing.clausesText,
        memberId: body.memberId !== undefined ? cleanString(body.memberId, 120) || undefined : existing.memberId,
        adminNotes: body.adminNotes !== undefined ? cleanString(body.adminNotes, 500) || undefined : existing.adminNotes,
        updatedAt: now,
      });

      await setDoc(ref, updated);
      return res.json({ contract: updated });
    } catch (err) {
      console.error('[admin/contracts/:id PATCH] error:', err);
      return res.status(500).json({ error: 'Erro ao atualizar contrato.' });
    }
  });

  app.delete('/api/admin/contracts/:id', requireAdmin, async (req, res) => {
    try {
      const contractId = cleanString(req.params.id, 120);
      const docId = contractId.startsWith(CONTRACT_DOC_PREFIX)
        ? contractId
        : `${CONTRACT_DOC_PREFIX}${contractId}`;
      if (docId === CONTRACT_TEMPLATE_DOC_ID) {
        return res.status(400).json({ error: 'Não é possível excluir o modelo padrão.' });
      }
      await deleteDoc(doc(db, 'eventos_interesses', docId));
      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/contracts/:id DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao excluir contrato.' });
    }
  });

  // ===========================================================================
  // SITE INSTITUCIONAL — BLOG / MATÉRIAS & ANÚNCIOS COMERCIAIS (P / M / G)
  // Stored under eventos_interesses with docId prefixes "art_" and "ad_"
  // ===========================================================================

  app.get('/api/public/site-content', async (_req, res) => {
    try {
      const snap = await getDocs(collection(db, 'eventos_interesses'));
      const articles: SiteArticle[] = [];
      const ads: SiteAd[] = [];
      const testimonials: SiteTestimonial[] = [];

      for (const d of snap.docs) {
        if (d.id.startsWith(SITE_ARTICLE_DOC_PREFIX)) {
          const item = d.data() as SiteArticle;
          if (item && item.active !== false) {
            articles.push({ ...item, id: item.id || d.id.slice(SITE_ARTICLE_DOC_PREFIX.length) });
          }
        } else if (d.id.startsWith(SITE_AD_DOC_PREFIX)) {
          const item = d.data() as SiteAd;
          if (item && isAdWithinDateWindow(item)) {
            // Segurança / Privacidade: NUNCA expor valores comerciais no /site público
            const {
              monthlyValue: _mv,
              installmentsCount: _ic,
              paymentDueDay: _pd,
              ...publicAd
            } = item;
            ads.push({ ...publicAd, id: item.id || d.id.slice(SITE_AD_DOC_PREFIX.length) });
          }
        } else if (d.id.startsWith(SITE_TESTIMONIAL_DOC_PREFIX)) {
          const item = d.data() as SiteTestimonial;
          if (item && item.active !== false) {
            testimonials.push({
              ...item,
              id: item.id || d.id.slice(SITE_TESTIMONIAL_DOC_PREFIX.length),
            });
          }
        }
      }

      articles.sort(
        (a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.createdAt || 0) - (a.createdAt || 0)
      );
      ads.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (b.createdAt || 0) - (a.createdAt || 0));
      testimonials.sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0) || (b.createdAt || 0) - (a.createdAt || 0)
      );

      res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
      return res.json({ articles, ads, testimonials });
    } catch (err) {
      console.error('[public/site-content GET] error:', err);
      return res.status(500).json({ error: 'Erro ao carregar conteúdo do site.' });
    }
  });

  app.get('/api/admin/site-content', requireAdmin, async (_req, res) => {
    try {
      const snap = await getDocs(collection(db, 'eventos_interesses'));
      const articles: SiteArticle[] = [];
      const ads: SiteAd[] = [];
      const testimonials: SiteTestimonial[] = [];

      for (const d of snap.docs) {
        if (d.id.startsWith(SITE_ARTICLE_DOC_PREFIX)) {
          const item = d.data() as SiteArticle;
          if (item) {
            articles.push({ ...item, id: item.id || d.id.slice(SITE_ARTICLE_DOC_PREFIX.length) });
          }
        } else if (d.id.startsWith(SITE_AD_DOC_PREFIX)) {
          const item = d.data() as SiteAd;
          if (item) {
            ads.push({ ...item, id: item.id || d.id.slice(SITE_AD_DOC_PREFIX.length) });
          }
        } else if (d.id.startsWith(SITE_TESTIMONIAL_DOC_PREFIX)) {
          const item = d.data() as SiteTestimonial;
          if (item) {
            testimonials.push({
              ...item,
              id: item.id || d.id.slice(SITE_TESTIMONIAL_DOC_PREFIX.length),
            });
          }
        }
      }

      articles.sort(
        (a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.createdAt || 0) - (a.createdAt || 0)
      );
      ads.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (b.createdAt || 0) - (a.createdAt || 0));
      testimonials.sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0) || (b.createdAt || 0) - (a.createdAt || 0)
      );

      return res.json({ articles, ads, testimonials });
    } catch (err) {
      console.error('[admin/site-content GET] error:', err);
      return res.status(500).json({ error: 'Erro ao carregar matérias, anúncios e depoimentos.' });
    }
  });

  const sanitizeArticleLinks = (raw: unknown): SiteArticleLink[] => {
    if (!Array.isArray(raw)) return [];
    return raw
      .slice(0, 10)
      .map((l: any) => ({
        label: cleanString(l?.label, 80) || 'Acessar link',
        url: sanitizeExternalUrl(cleanString(l?.url, 400)),
      }))
      .filter((l) => Boolean(l.url));
  };

  const clearOtherFeaturedArticles = async (keepDocId: string) => {
    const snap = await getDocs(collection(db, 'eventos_interesses'));
    const tasks: Promise<void>[] = [];
    for (const d of snap.docs) {
      if (d.id.startsWith(SITE_ARTICLE_DOC_PREFIX) && d.id !== keepDocId) {
        const data = d.data() as SiteArticle;
        if (data?.featured) {
          tasks.push(setDoc(d.ref, { ...data, featured: false, updatedAt: Date.now() }));
        }
      }
    }
    if (tasks.length > 0) {
      await Promise.all(tasks);
    }
  };

  app.post('/api/admin/site-articles', requireAdmin, async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, any>;
      const title = cleanString(body.title, 180);
      const content = cleanString(body.content, 15000);
      if (!title || !content) {
        return res.status(400).json({ error: 'Informe o título e o texto da matéria/entrevista.' });
      }
      const id = crypto.randomUUID().slice(0, 12);
      const now = Date.now();
      const todayBr = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' }).format(
        new Date()
      );
      const isFeatured = Boolean(body.featured);
      const docId = `${SITE_ARTICLE_DOC_PREFIX}${id}`;
      const article: SiteArticle = {
        id,
        title,
        category: cleanString(body.category, 60) || 'Entrevista',
        subtitle: cleanString(body.subtitle, 300),
        author: cleanString(body.author, 100),
        coverImage: cleanImageValue(body.coverImage, 220_000),
        content,
        links: sanitizeArticleLinks(body.links),
        publishedAtBr: cleanString(body.publishedAtBr, 20) || todayBr,
        active: body.active !== false,
        featured: isFeatured,
        createdAt: now,
        updatedAt: now,
      };
      if (isFeatured) {
        await clearOtherFeaturedArticles(docId);
      }
      await setDoc(doc(db, 'eventos_interesses', docId), article);
      return res.status(201).json({ article });
    } catch (err) {
      console.error('[admin/site-articles POST] error:', err);
      return res.status(500).json({ error: 'Erro ao publicar matéria/entrevista.' });
    }
  });

  app.patch('/api/admin/site-articles/:id', requireAdmin, async (req, res) => {
    try {
      const articleId = cleanString(req.params.id, 100);
      const docId = articleId.startsWith(SITE_ARTICLE_DOC_PREFIX)
        ? articleId
        : `${SITE_ARTICLE_DOC_PREFIX}${articleId}`;
      const ref = doc(db, 'eventos_interesses', docId);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        return res.status(404).json({ error: 'Matéria não encontrada.' });
      }
      const existing = snap.data() as SiteArticle;
      const body = (req.body || {}) as Record<string, any>;
      const title = body.title !== undefined ? cleanString(body.title, 180) : existing.title;
      const content =
        body.content !== undefined ? cleanString(body.content, 15000) : existing.content;
      if (!title || !content) {
        return res.status(400).json({ error: 'Informe o título e o texto da matéria/entrevista.' });
      }
      const nextFeatured =
        typeof body.featured === 'boolean' ? body.featured : Boolean(existing.featured);
      const updated: SiteArticle = {
        ...existing,
        title,
        category:
          body.category !== undefined ? cleanString(body.category, 60) || 'Entrevista' : existing.category,
        subtitle: body.subtitle !== undefined ? cleanString(body.subtitle, 300) : existing.subtitle,
        author: body.author !== undefined ? cleanString(body.author, 100) : existing.author,
        coverImage:
          body.coverImage !== undefined
            ? cleanImageValue(body.coverImage, 220_000)
            : existing.coverImage,
        content,
        links: body.links !== undefined ? sanitizeArticleLinks(body.links) : existing.links || [],
        publishedAtBr:
          body.publishedAtBr !== undefined
            ? cleanString(body.publishedAtBr, 20) || existing.publishedAtBr
            : existing.publishedAtBr,
        active: typeof body.active === 'boolean' ? body.active : existing.active,
        featured: nextFeatured,
        updatedAt: Date.now(),
      };
      if (nextFeatured) {
        await clearOtherFeaturedArticles(docId);
      }
      await setDoc(ref, updated);
      return res.json({ article: updated });
    } catch (err) {
      console.error('[admin/site-articles/:id PATCH] error:', err);
      return res.status(500).json({ error: 'Erro ao atualizar matéria/entrevista.' });
    }
  });

  app.delete('/api/admin/site-articles/:id', requireAdmin, async (req, res) => {
    try {
      const articleId = cleanString(req.params.id, 100);
      const docId = articleId.startsWith(SITE_ARTICLE_DOC_PREFIX)
        ? articleId
        : `${SITE_ARTICLE_DOC_PREFIX}${articleId}`;
      await deleteDoc(doc(db, 'eventos_interesses', docId));
      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/site-articles/:id DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao excluir matéria/entrevista.' });
    }
  });

  const normalizeAdSize = (raw: unknown): SiteAdSize => {
    const s = String(raw || '').toLowerCase().trim();
    if (s === 'pequeno' || s === 'grande') return s;
    return 'medio';
  };

  const sanitizeAdMoney = (raw: unknown): number => {
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.round(n * 100) / 100;
  };

  const sanitizeAdInstallments = (raw: unknown, fallback = 12): number => {
    const n = Math.round(Number(raw));
    if (!Number.isFinite(n) || n < 1) return fallback;
    return Math.min(60, Math.max(1, n));
  };

  app.post('/api/admin/site-ads', requireAdmin, async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, any>;
      const advertiserName = cleanString(body.advertiserName, 140);
      const ctaUrl = sanitizeExternalUrl(cleanString(body.ctaUrl, 400));
      if (!advertiserName) {
        return res.status(400).json({ error: 'Informe o nome do anunciante ou título do anúncio.' });
      }
      const id = crypto.randomUUID().slice(0, 12);
      const now = Date.now();
      const ad: SiteAd = {
        id,
        advertiserName,
        size: normalizeAdSize(body.size),
        image: cleanImageValue(body.image, 220_000),
        description: cleanString(body.description, 5000),
        ctaLabel: cleanString(body.ctaLabel, 60) || 'Saiba Mais',
        ctaUrl,
        startDateBr: cleanString(body.startDateBr, 20),
        endDateBr: cleanString(body.endDateBr, 20),
        monthlyValue: sanitizeAdMoney(body.monthlyValue),
        installmentsCount: sanitizeAdInstallments(body.installmentsCount, 12),
        ...(Number.isFinite(Number(body.paymentDueDay)) && Number(body.paymentDueDay) >= 1 && Number(body.paymentDueDay) <= 31
          ? { paymentDueDay: Math.round(Number(body.paymentDueDay)) }
          : {}),
        active: body.active !== false,
        order: Number.isFinite(Number(body.order)) ? Number(body.order) : 0,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(doc(db, 'eventos_interesses', `${SITE_AD_DOC_PREFIX}${id}`), ad);
      return res.status(201).json({ ad });
    } catch (err) {
      console.error('[admin/site-ads POST] error:', err);
      return res.status(500).json({ error: 'Erro ao cadastrar anúncio.' });
    }
  });

  app.patch('/api/admin/site-ads/:id', requireAdmin, async (req, res) => {
    try {
      const adId = cleanString(req.params.id, 100);
      const docId = adId.startsWith(SITE_AD_DOC_PREFIX) ? adId : `${SITE_AD_DOC_PREFIX}${adId}`;
      const ref = doc(db, 'eventos_interesses', docId);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        return res.status(404).json({ error: 'Anúncio não encontrado.' });
      }
      const existing = snap.data() as SiteAd;
      const body = (req.body || {}) as Record<string, any>;
      const advertiserName =
        body.advertiserName !== undefined
          ? cleanString(body.advertiserName, 140)
          : existing.advertiserName;
      if (!advertiserName) {
        return res.status(400).json({ error: 'Informe o nome do anunciante.' });
      }
      const nextDueDay =
        body.paymentDueDay !== undefined
          ? Number.isFinite(Number(body.paymentDueDay)) &&
            Number(body.paymentDueDay) >= 1 &&
            Number(body.paymentDueDay) <= 31
            ? Math.round(Number(body.paymentDueDay))
            : undefined
          : existing.paymentDueDay;
      const updated: SiteAd = {
        ...existing,
        advertiserName,
        size: body.size !== undefined ? normalizeAdSize(body.size) : existing.size,
        image: body.image !== undefined ? cleanImageValue(body.image, 220_000) : existing.image,
        description:
          body.description !== undefined ? cleanString(body.description, 5000) : existing.description,
        ctaLabel:
          body.ctaLabel !== undefined
            ? cleanString(body.ctaLabel, 60) || 'Saiba Mais'
            : existing.ctaLabel,
        ctaUrl:
          body.ctaUrl !== undefined
            ? sanitizeExternalUrl(cleanString(body.ctaUrl, 400))
            : existing.ctaUrl,
        startDateBr:
          body.startDateBr !== undefined ? cleanString(body.startDateBr, 20) : existing.startDateBr,
        endDateBr:
          body.endDateBr !== undefined ? cleanString(body.endDateBr, 20) : existing.endDateBr,
        monthlyValue:
          body.monthlyValue !== undefined
            ? sanitizeAdMoney(body.monthlyValue)
            : existing.monthlyValue ?? 0,
        installmentsCount:
          body.installmentsCount !== undefined
            ? sanitizeAdInstallments(body.installmentsCount, 12)
            : existing.installmentsCount ?? 12,
        ...(nextDueDay !== undefined ? { paymentDueDay: nextDueDay } : {}),
        active: typeof body.active === 'boolean' ? body.active : existing.active,
        order:
          body.order !== undefined && Number.isFinite(Number(body.order))
            ? Number(body.order)
            : existing.order,
        updatedAt: Date.now(),
      };
      if (nextDueDay === undefined && 'paymentDueDay' in updated) {
        delete updated.paymentDueDay;
      }
      await setDoc(ref, updated);
      return res.json({ ad: updated });
    } catch (err) {
      console.error('[admin/site-ads/:id PATCH] error:', err);
      return res.status(500).json({ error: 'Erro ao atualizar anúncio.' });
    }
  });

  app.delete('/api/admin/site-ads/:id', requireAdmin, async (req, res) => {
    try {
      const adId = cleanString(req.params.id, 100);
      const docId = adId.startsWith(SITE_AD_DOC_PREFIX) ? adId : `${SITE_AD_DOC_PREFIX}${adId}`;
      await deleteDoc(doc(db, 'eventos_interesses', docId));
      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/site-ads/:id DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao excluir anúncio.' });
    }
  });

  // =========================================================================
  // FINANCEIRO DE ANÚNCIOS DO SITE (Comissão 90% Damas / 10% Easy Byz · 12x)
  // =========================================================================

  app.get('/api/admin/ad-finance', requireAdmin, async (_req, res) => {
    try {
      const snap = await getDocs(collection(db, 'eventos_interesses'));
      const ads: SiteAd[] = [];
      const payments: SiteAdPaymentRecord[] = [];
      const settlements: SiteAdSettlementRecord[] = [];

      for (const d of snap.docs) {
        if (d.id.startsWith(SITE_AD_DOC_PREFIX)) {
          const item = d.data() as SiteAd;
          if (item) {
            ads.push({ ...item, id: item.id || d.id.slice(SITE_AD_DOC_PREFIX.length) });
          }
        } else if (d.id.startsWith(SITE_AD_PAYMENT_DOC_PREFIX)) {
          const item = d.data() as SiteAdPaymentRecord;
          if (item) {
            payments.push({ ...item, id: item.id || d.id.slice(SITE_AD_PAYMENT_DOC_PREFIX.length) });
          }
        } else if (d.id.startsWith(SITE_AD_SETTLEMENT_DOC_PREFIX)) {
          const item = d.data() as SiteAdSettlementRecord;
          if (item) {
            settlements.push({
              ...item,
              id: item.id || d.id.slice(SITE_AD_SETTLEMENT_DOC_PREFIX.length),
            });
          }
        }
      }

      ads.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (b.createdAt || 0) - (a.createdAt || 0));
      payments.sort((a, b) => (b.receivedAt || 0) - (a.receivedAt || 0) || (b.createdAt || 0) - (a.createdAt || 0));
      settlements.sort((a, b) => (b.monthKey || '').localeCompare(a.monthKey || ''));

      return res.json({ ads, payments, settlements });
    } catch (err) {
      console.error('[admin/ad-finance GET] error:', err);
      return res.status(500).json({ error: 'Erro ao carregar financeiro de anúncios.' });
    }
  });

  app.post('/api/admin/ad-finance/payments', requireAdmin, async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, any>;
      const adId = cleanString(body.adId, 100);
      const advertiserName = cleanString(body.advertiserName, 140);
      const amount = sanitizeAdMoney(body.amount);
      if (!advertiserName || amount <= 0) {
        return res
          .status(400)
          .json({ error: 'Informe o anunciante e um valor de parcela maior que zero.' });
      }
      const todayBr = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' }).format(
        new Date()
      );
      const dateBr = cleanString(body.dateBr, 20) || todayBr;
      const receivedAt = parseAdPaymentDateMs(dateBr);
      const installmentsTotal = sanitizeAdInstallments(body.installmentsTotal, 12);
      const installmentNumber = Math.min(
        installmentsTotal,
        Math.max(1, Math.round(Number(body.installmentNumber) || 1))
      );
      const damasShare = Math.round(amount * 90) / 100;
      const easyByzShare = Math.round((amount - damasShare) * 100) / 100;
      const validMethods = ['pix', 'boleto', 'cartao', 'dinheiro', 'outro'] as const;
      const rawMethod = String(body.paymentMethod || 'pix').toLowerCase().trim();
      const paymentMethod = (validMethods as readonly string[]).includes(rawMethod)
        ? (rawMethod as SiteAdPaymentRecord['paymentMethod'])
        : 'pix';

      const id = crypto.randomUUID().slice(0, 12);
      const now = Date.now();
      const payment: SiteAdPaymentRecord = {
        id,
        adId: adId || id,
        advertiserName,
        adSize: normalizeAdSize(body.adSize),
        installmentNumber,
        installmentsTotal,
        dateBr,
        receivedAt,
        amount,
        damasShare,
        easyByzShare,
        paymentMethod,
        notes: cleanString(body.notes, 300),
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(doc(db, 'eventos_interesses', `${SITE_AD_PAYMENT_DOC_PREFIX}${id}`), payment);
      return res.status(201).json({ payment });
    } catch (err) {
      console.error('[admin/ad-finance/payments POST] error:', err);
      return res.status(500).json({ error: 'Erro ao registrar parcela do anúncio.' });
    }
  });

  app.delete('/api/admin/ad-finance/payments/:id', requireAdmin, async (req, res) => {
    try {
      const payId = cleanString(req.params.id, 100);
      const docId = payId.startsWith(SITE_AD_PAYMENT_DOC_PREFIX)
        ? payId
        : `${SITE_AD_PAYMENT_DOC_PREFIX}${payId}`;
      await deleteDoc(doc(db, 'eventos_interesses', docId));
      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/ad-finance/payments/:id DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao remover parcela do anúncio.' });
    }
  });

  app.post('/api/admin/ad-finance/settlements', requireAdmin, async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, any>;
      const monthKey = cleanString(body.monthKey, 20);
      if (!/^\d{4}-\d{2}$/.test(monthKey)) {
        return res.status(400).json({ error: 'Informe um mês válido (AAAA-MM) para o acerto.' });
      }
      const totalAmount = sanitizeAdMoney(body.totalAmount);
      const damasTotal =
        body.damasTotal !== undefined
          ? sanitizeAdMoney(body.damasTotal)
          : Math.round(totalAmount * 90) / 100;
      const easyByzTotal =
        body.easyByzTotal !== undefined
          ? sanitizeAdMoney(body.easyByzTotal)
          : Math.round((totalAmount - damasTotal) * 100) / 100;

      const settlement: SiteAdSettlementRecord = {
        id: monthKey,
        monthKey,
        monthLabel: cleanString(body.monthLabel, 60) || monthKey,
        paymentsCount: Math.max(0, Math.round(Number(body.paymentsCount) || 0)),
        totalAmount,
        damasTotal,
        easyByzTotal,
        paidAt: Date.now(),
        notes: cleanString(body.notes, 300),
      };
      await setDoc(
        doc(db, 'eventos_interesses', `${SITE_AD_SETTLEMENT_DOC_PREFIX}${monthKey}`),
        settlement
      );
      return res.status(201).json({ settlement });
    } catch (err) {
      console.error('[admin/ad-finance/settlements POST] error:', err);
      return res.status(500).json({ error: 'Erro ao registrar acerto mensal dos anúncios.' });
    }
  });

  app.delete('/api/admin/ad-finance/settlements/:id', requireAdmin, async (req, res) => {
    try {
      const setId = cleanString(req.params.id, 100);
      const docId = setId.startsWith(SITE_AD_SETTLEMENT_DOC_PREFIX)
        ? setId
        : `${SITE_AD_SETTLEMENT_DOC_PREFIX}${setId}`;
      await deleteDoc(doc(db, 'eventos_interesses', docId));
      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/ad-finance/settlements/:id DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao excluir registro de acerto mensal.' });
    }
  });

  app.post('/api/admin/site-testimonials', requireAdmin, async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, any>;
      const authorName = cleanString(body.authorName, 100);
      const quote = cleanString(body.quote, 900);
      if (!authorName || !quote) {
        return res.status(400).json({ error: 'Informe o nome e o depoimento da participante.' });
      }
      const id = crypto.randomUUID().slice(0, 12);
      const now = Date.now();
      const testimonial: SiteTestimonial = {
        id,
        authorName,
        brandName: cleanString(body.brandName, 120),
        quote,
        avatar: cleanImageValue(body.avatar, 160_000),
        active: body.active !== false,
        order: Number.isFinite(Number(body.order)) ? Number(body.order) : 0,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(
        doc(db, 'eventos_interesses', `${SITE_TESTIMONIAL_DOC_PREFIX}${id}`),
        testimonial
      );
      return res.status(201).json({ testimonial });
    } catch (err) {
      console.error('[admin/site-testimonials POST] error:', err);
      return res.status(500).json({ error: 'Erro ao salvar depoimento.' });
    }
  });

  app.patch('/api/admin/site-testimonials/:id', requireAdmin, async (req, res) => {
    try {
      const depId = cleanString(req.params.id, 100);
      const docId = depId.startsWith(SITE_TESTIMONIAL_DOC_PREFIX)
        ? depId
        : `${SITE_TESTIMONIAL_DOC_PREFIX}${depId}`;
      const ref = doc(db, 'eventos_interesses', docId);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        return res.status(404).json({ error: 'Depoimento não encontrado.' });
      }
      const existing = snap.data() as SiteTestimonial;
      const body = (req.body || {}) as Record<string, any>;
      const authorName =
        body.authorName !== undefined ? cleanString(body.authorName, 100) : existing.authorName;
      const quote = body.quote !== undefined ? cleanString(body.quote, 900) : existing.quote;
      if (!authorName || !quote) {
        return res.status(400).json({ error: 'Informe o nome e o texto do depoimento.' });
      }
      const updated: SiteTestimonial = {
        ...existing,
        authorName,
        brandName:
          body.brandName !== undefined ? cleanString(body.brandName, 120) : existing.brandName,
        quote,
        avatar:
          body.avatar !== undefined ? cleanImageValue(body.avatar, 160_000) : existing.avatar,
        active: typeof body.active === 'boolean' ? body.active : existing.active,
        order:
          body.order !== undefined && Number.isFinite(Number(body.order))
            ? Number(body.order)
            : existing.order,
        updatedAt: Date.now(),
      };
      await setDoc(ref, updated);
      return res.json({ testimonial: updated });
    } catch (err) {
      console.error('[admin/site-testimonials/:id PATCH] error:', err);
      return res.status(500).json({ error: 'Erro ao atualizar depoimento.' });
    }
  });

  app.delete('/api/admin/site-testimonials/:id', requireAdmin, async (req, res) => {
    try {
      const depId = cleanString(req.params.id, 100);
      const docId = depId.startsWith(SITE_TESTIMONIAL_DOC_PREFIX)
        ? depId
        : `${SITE_TESTIMONIAL_DOC_PREFIX}${depId}`;
      await deleteDoc(doc(db, 'eventos_interesses', docId));
      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/site-testimonials/:id DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao excluir depoimento.' });
    }
  });

  // ===========================================================================
  // PUBLIC AMBIENT AUDIO STREAM PROXY (GOOGLE DRIVE ALLOWLISTED ONLY)
  // ===========================================================================
  const isAllowedDriveAudioHost = (hostname: string): boolean => {
    const h = hostname.toLowerCase();
    return (
      h === 'drive.google.com' ||
      h === 'drive.usercontent.google.com' ||
      h === 'docs.google.com' ||
      h.endsWith('.googleusercontent.com')
    );
  };

  app.get('/api/audio/drive/:fileId', async (req, res) => {
    try {
      const fileId = cleanString(req.params.fileId, 90);
      if (!/^[A-Za-z0-9_-]{10,80}$/.test(fileId)) {
        return res.status(400).json({ error: 'Identificador de áudio inválido.' });
      }

      const rawRange = typeof req.headers.range === 'string' ? req.headers.range.trim() : '';
      const safeRange = /^bytes=\d*-\d*$/.test(rawRange) ? rawRange : '';

      let currentUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`;
      let upstream: globalThis.Response | null = null;

      for (let hop = 0; hop < 5; hop++) {
        const parsed = new URL(currentUrl);
        if (parsed.protocol !== 'https:' || !isAllowedDriveAudioHost(parsed.hostname)) {
          return res.status(403).json({ error: 'Origem de áudio não permitida.' });
        }

        const headers: Record<string, string> = {
          'User-Agent': 'DamasEmMovimentoAudioProxy/1.0',
        };
        if (safeRange) {
          headers.Range = safeRange;
        }

        const resp = await fetch(currentUrl, {
          method: 'GET',
          headers,
          redirect: 'manual',
        });

        if (resp.status >= 300 && resp.status < 400) {
          const loc = resp.headers.get('location');
          if (!loc) {
            return res.status(502).json({ error: 'Redirecionamento de áudio inválido.' });
          }
          currentUrl = new URL(loc, currentUrl).toString();
          continue;
        }

        upstream = resp;
        break;
      }

      if (!upstream || (!upstream.ok && upstream.status !== 206)) {
        return res.status(502).json({ error: 'Áudio indisponível no momento.' });
      }

      const upstreamType = (upstream.headers.get('content-type') || '').toLowerCase();
      if (upstreamType.startsWith('text/html')) {
        return res.status(502).json({
          error: 'O arquivo do Google Drive precisa estar compartilhado como público.',
        });
      }

      const contentType = upstreamType.startsWith('audio/') ? upstreamType : 'audio/mpeg';
      const contentLength = upstream.headers.get('content-length');
      const contentRange = upstream.headers.get('content-range');

      res.status(upstream.status);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      if (contentRange) res.setHeader('Content-Range', contentRange);

      if (!upstream.body) {
        return res.end();
      }

      const reader = upstream.body.getReader();
      let clientClosed = false;
      req.on('close', () => {
        clientClosed = true;
        reader.cancel().catch(() => {});
      });

      while (!clientClosed) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && value.byteLength > 0) {
          res.write(Buffer.from(value));
        }
      }
      if (!clientClosed) {
        res.end();
      }
    } catch (err) {
      console.error('[audio/drive/:fileId GET] error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Erro ao reproduzir áudio ambiente.' });
      } else {
        res.end();
      }
    }
  });

  // ===========================================================================
  // CATÁLOGO DE BENEFÍCIOS DO ASSOCIADO DAMAS (/beneficiosassociadosdamas)
  // Stored under eventos_interesses with docId prefix "assoc_ben_"
  // ===========================================================================
  const ASSOC_BENEFIT_DOC_PREFIX = 'assoc_ben_';

  const sortAssociadoBenefits = (list: AssociadoBenefitPartner[]) =>
    [...list].sort(
      (a, b) =>
        (b.featured ? 1 : 0) - (a.featured ? 1 : 0) ||
        (a.order ?? 0) - (b.order ?? 0) ||
        (a.businessName || '').localeCompare(b.businessName || '', 'pt-BR', { sensitivity: 'base' })
    );

  const sanitizeServiceMode = (raw: unknown): ServiceMode => {
    const val = String(raw || '').toLowerCase().trim();
    if (val === 'presencial' || val === 'online') return val;
    return 'ambos';
  };

  app.get('/api/public/associado-benefits', async (_req, res) => {
    try {
      const snap = await getDocs(collection(db, 'eventos_interesses'));
      const benefits = sortAssociadoBenefits(
        snap.docs
          .filter((d) => d.id.startsWith(ASSOC_BENEFIT_DOC_PREFIX))
          .map((d) => d.data() as AssociadoBenefitPartner)
          .filter((b) => b && b.active !== false)
      );
      return res.json({ benefits });
    } catch (err) {
      console.error('[public/associado-benefits GET] error:', err);
      return res.status(500).json({ error: 'Erro ao carregar catálogo de benefícios.' });
    }
  });

  app.get('/api/admin/associado-benefits', requireAdmin, async (_req, res) => {
    try {
      const snap = await getDocs(collection(db, 'eventos_interesses'));
      const benefits = sortAssociadoBenefits(
        snap.docs
          .filter((d) => d.id.startsWith(ASSOC_BENEFIT_DOC_PREFIX))
          .map((d) => d.data() as AssociadoBenefitPartner)
      );
      return res.json({ benefits });
    } catch (err) {
      console.error('[admin/associado-benefits GET] error:', err);
      return res.status(500).json({ error: 'Erro ao carregar parceiros do Associado Damas.' });
    }
  });

  app.post('/api/admin/associado-benefits', requireAdmin, async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, any>;
      const businessName = cleanString(body.businessName, 140);
      const benefitHeadline = cleanString(body.benefitHeadline, 180);
      if (!businessName || !benefitHeadline) {
        return res.status(400).json({
          error: 'Informe o nome da marca/profissional e o benefício exclusivo oferecido.',
        });
      }
      const id = generateId('aben');
      const now = Date.now();
      const benefit: AssociadoBenefitPartner = stripUndefined({
        id,
        businessName,
        professionalName: cleanString(body.professionalName, 120) || undefined,
        category: cleanString(body.category, 80) || 'Serviços & Comércio',
        benefitHeadline,
        benefitDetails: cleanString(body.benefitDetails, 2500) || undefined,
        howToUse: cleanString(body.howToUse, 500) || undefined,
        city: cleanString(body.city, 80) || 'Cabreúva · SP',
        serviceMode: sanitizeServiceMode(body.serviceMode),
        whatsapp: cleanString(body.whatsapp, 30),
        instagram: cleanString(body.instagram, 160) || undefined,
        website: body.website ? sanitizeExternalUrl(cleanString(body.website, 300)) || undefined : undefined,
        logo: cleanImageValue(body.logo, 180_000) || undefined,
        active: body.active !== false,
        featured: Boolean(body.featured),
        order: Number.isFinite(Number(body.order)) ? Math.round(Number(body.order)) : 0,
        createdAt: now,
        updatedAt: now,
      });

      await setDoc(doc(db, 'eventos_interesses', `${ASSOC_BENEFIT_DOC_PREFIX}${id}`), benefit);
      return res.status(201).json({ benefit });
    } catch (err) {
      console.error('[admin/associado-benefits POST] error:', err);
      return res.status(500).json({ error: 'Erro ao cadastrar parceiro de benefícios.' });
    }
  });

  app.patch('/api/admin/associado-benefits/:id', requireAdmin, async (req, res) => {
    try {
      const rawId = cleanString(req.params.id, 100);
      const docId = rawId.startsWith(ASSOC_BENEFIT_DOC_PREFIX)
        ? rawId
        : `${ASSOC_BENEFIT_DOC_PREFIX}${rawId}`;
      const ref = doc(db, 'eventos_interesses', docId);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        return res.status(404).json({ error: 'Parceiro de benefícios não encontrado.' });
      }
      const existing = snap.data() as AssociadoBenefitPartner;
      const body = (req.body || {}) as Record<string, any>;
      const businessName =
        body.businessName !== undefined
          ? cleanString(body.businessName, 140)
          : existing.businessName;
      const benefitHeadline =
        body.benefitHeadline !== undefined
          ? cleanString(body.benefitHeadline, 180)
          : existing.benefitHeadline;
      if (!businessName || !benefitHeadline) {
        return res.status(400).json({
          error: 'Informe o nome da marca/profissional e o benefício exclusivo oferecido.',
        });
      }

      const updated: AssociadoBenefitPartner = stripUndefined({
        ...existing,
        businessName,
        professionalName:
          body.professionalName !== undefined
            ? cleanString(body.professionalName, 120) || undefined
            : existing.professionalName,
        category:
          body.category !== undefined
            ? cleanString(body.category, 80) || 'Serviços & Comércio'
            : existing.category,
        benefitHeadline,
        benefitDetails:
          body.benefitDetails !== undefined
            ? cleanString(body.benefitDetails, 2500) || undefined
            : existing.benefitDetails,
        howToUse:
          body.howToUse !== undefined
            ? cleanString(body.howToUse, 500) || undefined
            : existing.howToUse,
        city:
          body.city !== undefined
            ? cleanString(body.city, 80) || 'Cabreúva · SP'
            : existing.city,
        serviceMode:
          body.serviceMode !== undefined
            ? sanitizeServiceMode(body.serviceMode)
            : existing.serviceMode || 'ambos',
        whatsapp:
          body.whatsapp !== undefined ? cleanString(body.whatsapp, 30) : existing.whatsapp,
        instagram:
          body.instagram !== undefined
            ? cleanString(body.instagram, 160) || undefined
            : existing.instagram,
        website:
          body.website !== undefined
            ? sanitizeExternalUrl(cleanString(body.website, 300)) || undefined
            : existing.website,
        logo:
          body.logo !== undefined
            ? cleanImageValue(body.logo, 180_000) || undefined
            : existing.logo,
        active: typeof body.active === 'boolean' ? body.active : existing.active,
        featured: typeof body.featured === 'boolean' ? body.featured : Boolean(existing.featured),
        order:
          body.order !== undefined && Number.isFinite(Number(body.order))
            ? Math.round(Number(body.order))
            : existing.order ?? 0,
        updatedAt: Date.now(),
      });

      await setDoc(ref, updated);
      return res.json({ benefit: updated });
    } catch (err) {
      console.error('[admin/associado-benefits/:id PATCH] error:', err);
      return res.status(500).json({ error: 'Erro ao atualizar parceiro de benefícios.' });
    }
  });

  app.delete('/api/admin/associado-benefits/:id', requireAdmin, async (req, res) => {
    try {
      const rawId = cleanString(req.params.id, 100);
      const docId = rawId.startsWith(ASSOC_BENEFIT_DOC_PREFIX)
        ? rawId
        : `${ASSOC_BENEFIT_DOC_PREFIX}${rawId}`;
      await deleteDoc(doc(db, 'eventos_interesses', docId));
      return res.json({ ok: true });
    } catch (err) {
      console.error('[admin/associado-benefits/:id DELETE] error:', err);
      return res.status(500).json({ error: 'Erro ao excluir parceiro de benefícios.' });
    }
  });

  // =========================================================================
  // ETAPA 2: 6 PATROCINADORES VITRINE, AVALIAÇÃO 5 ESTRELAS & SELO EXCELÊNCIA
  // =========================================================================
  const VITRINE_SPONSORS_DOC_ID = 'vit_sponsors_cfg';
  const EXCELLENCE_CONFIG_DOC_ID = 'exc_seal_cfg';
  const EXCELLENCE_PROGRESS_PREFIX = 'exc_prog_';
  const BRAND_RATING_PREFIX = 'br_rate_';

  const extractYoutubeVideoId = (input: string): string => {
    const raw = String(input || '').trim();
    if (!raw) return '';
    if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return raw;
    try {
      const withProto = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      const u = new URL(withProto);
      const host = u.hostname.toLowerCase().replace(/^www\./, '');
      if (host === 'youtu.be') {
        const seg = u.pathname.split('/').filter(Boolean)[0] || '';
        return /^[A-Za-z0-9_-]{11}$/.test(seg) ? seg : '';
      }
      if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
        const vParam = u.searchParams.get('v') || '';
        if (/^[A-Za-z0-9_-]{11}$/.test(vParam)) return vParam;
        const parts = u.pathname.split('/').filter(Boolean);
        if ((parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') && parts[1]) {
          return /^[A-Za-z0-9_-]{11}$/.test(parts[1]) ? parts[1] : '';
        }
      }
    } catch {
      return '';
    }
    return '';
  };

  const getTodayYmdBRT = (): number => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const y = Number(parts.find((p) => p.type === 'year')?.value || '2026');
    const m = Number(parts.find((p) => p.type === 'month')?.value || '1');
    const d = Number(parts.find((p) => p.type === 'day')?.value || '1');
    return y * 10000 + m * 100 + d;
  };

  const parseBrDateToYmd = (dateBr?: string): number | null => {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(dateBr || '').trim());
    if (!m) return null;
    return Number(m[3]) * 10000 + Number(m[2]) * 100 + Number(m[1]);
  };

  const isWithinScheduleBRT = (startDateBr?: string, endDateBr?: string): boolean => {
    const today = getTodayYmdBRT();
    const start = parseBrDateToYmd(startDateBr);
    const end = parseBrDateToYmd(endDateBr);
    if (start !== null && today < start) return false;
    if (end !== null && today > end) return false;
    return true;
  };

  const buildDefaultVitrineSponsors = () =>
    Array.from({ length: 6 }, (_, idx) => ({
      id: `vit_spon_${idx + 1}`,
      slotNumber: idx + 1,
      name: '',
      image: '',
      url: '',
      startDateBr: '',
      endDateBr: '',
      active: true,
    }));

  const DEFAULT_EXCELLENCE_SEAL_IMAGE_URL =
    'https://raw.githubusercontent.com/easybyzcreator/imagens/81cd884949d52a7d15b395477521c1dcd622a895/selo%20damas%20de%20excelencia.png';

  const buildDefaultExcellenceConfig = () => ({
    enabled: true,
    sealName: 'Selo Damas de Excelência',
    sealImage: DEFAULT_EXCELLENCE_SEAL_IMAGE_URL,
    introText:
      'Assista às aulas oficiais completas e responda ao questionário de qualidade no atendimento para conquistar o Selo Damas de Excelência no card da sua marca na Vitrine Pública.',
    passingScore: 85,
    lessons: [] as Array<{
      id: string;
      title: string;
      description?: string;
      youtubeUrl: string;
      youtubeVideoId: string;
      order: number;
      active: boolean;
    }>,
    questions: [] as Array<{
      id: string;
      question: string;
      options: string[];
      correctIndex: number;
    }>,
    updatedAt: Date.now(),
  });

  const loadExcellenceConfigDoc = async () => {
    const snap = await getDoc(doc(db, 'eventos_interesses', EXCELLENCE_CONFIG_DOC_ID));
    const defaults = buildDefaultExcellenceConfig();
    if (!snap.exists()) return defaults;
    const raw = snap.data() as Record<string, any>;
    return {
      enabled: raw.enabled !== false,
      sealName: cleanString(raw.sealName, 80) || defaults.sealName,
      sealImage: cleanImageValue(raw.sealImage, 160_000) || DEFAULT_EXCELLENCE_SEAL_IMAGE_URL,
      introText: cleanString(raw.introText, 600) || defaults.introText,
      passingScore:
        Number.isFinite(Number(raw.passingScore))
          ? Math.min(100, Math.max(50, Math.round(Number(raw.passingScore))))
          : 85,
      lessons: Array.isArray(raw.lessons) ? raw.lessons : [],
      questions: Array.isArray(raw.questions) ? raw.questions : [],
      updatedAt: Number(raw.updatedAt) || Date.now(),
    };
  };

  const syncExcellenceSealOnMemberBrands = async (
    memberId: string,
    earned: boolean,
    earnedAt?: number
  ) => {
    const brandsSnap = await getDocs(collection(db, 'marcas'));
    const updates: Promise<void>[] = [];
    for (const d of brandsSnap.docs) {
      const b = d.data() as Record<string, any>;
      if (String(b.memberId || '') === memberId) {
        updates.push(
          setDoc(
            doc(db, 'marcas', d.id),
            stripUndefined({
              ...b,
              excellenceSeal: earned,
              excellenceSealEarnedAt: earned ? earnedAt || Date.now() : undefined,
              updatedAt: Date.now(),
            })
          )
        );
      }
    }
    await Promise.all(updates);
  };

  // Public Vitrine extras (6 scheduled sponsors + Excellence Seal artwork)
  app.get('/api/public/vitrine-extras', async (_req, res) => {
    try {
      const [sponSnap, excCfg] = await Promise.all([
        getDoc(doc(db, 'eventos_interesses', VITRINE_SPONSORS_DOC_ID)),
        loadExcellenceConfigDoc(),
      ]);

      const rawSponsors = sponSnap.exists() ? (sponSnap.data() as Record<string, any>) : null;
      const allSlots =
        rawSponsors && Array.isArray(rawSponsors.sponsors)
          ? rawSponsors.sponsors
          : buildDefaultVitrineSponsors();
      const showEmptySlots = rawSponsors ? rawSponsors.showEmptySlots !== false : true;

      const publicSlots = allSlots.slice(0, 6).map((slot: any, idx: number) => {
        const image = cleanImageValue(slot?.image, 140_000);
        const url = sanitizeExternalUrl(cleanString(slot?.url, 400));
        const active = slot?.active !== false;
        const inDate = isWithinScheduleBRT(slot?.startDateBr, slot?.endDateBr);
        const live = Boolean(active && image && inDate);
        return {
          id: cleanString(slot?.id, 40) || `vit_spon_${idx + 1}`,
          slotNumber: idx + 1,
          name: live ? cleanString(slot?.name, 80) : '',
          image: live ? image : '',
          url: live ? url : '',
          active: live,
        };
      });

      return res.json({
        sponsors: publicSlots,
        showEmptySlots,
        sealImage: excCfg.sealImage || '',
        sealName: excCfg.sealName || 'Selo Damas de Excelência',
      });
    } catch (err) {
      console.error('[public/vitrine-extras GET] error:', err);
      return res.status(500).json({ error: 'Erro ao carregar destaques da Vitrine.' });
    }
  });

  // Public 5-Star Rating per Brand (rate-limited + deduplicated per visitorKey)
  app.post('/api/public/brands/:brandId/rate', async (req, res) => {
    try {
      const ip = getClientIp(req);
      if (!checkRateLimit(`brand_rate:${ip}`, 30, 10 * 60 * 1000)) {
        return res
          .status(429)
          .json({ error: 'Muitas avaliações seguidas. Aguarde alguns instantes e tente novamente.' });
      }

      const brandId = cleanString(req.params.brandId, 100);
      if (!brandId) {
        return res.status(400).json({ error: 'Marca inválida.' });
      }

      const rawRating = Number(req.body?.rating);
      if (!Number.isInteger(rawRating) || rawRating < 1 || rawRating > 5) {
        return res.status(400).json({ error: 'Escolha uma nota de 1 a 5 estrelas.' });
      }

      const rawVisitor = cleanString(req.body?.visitorKey, 80);
      const voterHash = crypto
        .createHash('sha256')
        .update(`${rawVisitor || ip}::${brandId}`)
        .digest('hex')
        .slice(0, 20);

      const brandRef = doc(db, 'marcas', brandId);
      const brandSnap = await getDoc(brandRef);
      if (!brandSnap.exists()) {
        return res.status(404).json({ error: 'Marca não encontrada.' });
      }

      const ratingDocRef = doc(db, 'eventos_interesses', `${BRAND_RATING_PREFIX}${brandId}`);
      const ratingSnap = await getDoc(ratingDocRef);
      const existingData = ratingSnap.exists()
        ? (ratingSnap.data() as Record<string, any>)
        : { votes: {} };

      const votesMap: Record<string, number> =
        existingData.votes && typeof existingData.votes === 'object'
          ? { ...(existingData.votes as Record<string, number>) }
          : {};

      // Enforce strictly 1 rating per device per brand (no duplicate votes or re-voting)
      if (votesMap[voterHash] !== undefined) {
        const existingValues = Object.values(votesMap).filter(
          (v) => typeof v === 'number' && v >= 1 && v <= 5
        );
        const existingCount = existingValues.length;
        const existingAvg =
          existingCount > 0
            ? Math.round((existingValues.reduce((acc, v) => acc + v, 0) / existingCount) * 10) / 10
            : 0;
        return res.status(409).json({
          error: 'Este dispositivo já avaliou esta marca.',
          alreadyRated: true,
          ratingAvg: existingAvg,
          ratingCount: existingCount,
          userRating: votesMap[voterHash],
        });
      }

      votesMap[voterHash] = rawRating;

      const values = Object.values(votesMap).filter(
        (v) => typeof v === 'number' && v >= 1 && v <= 5
      );
      const ratingCount = values.length;
      const ratingAvg =
        ratingCount > 0
          ? Math.round((values.reduce((acc, v) => acc + v, 0) / ratingCount) * 10) / 10
          : 0;

      await setDoc(ratingDocRef, {
        kind: 'brand_ratings',
        brandId,
        votes: votesMap,
        ratingAvg,
        ratingCount,
        updatedAt: Date.now(),
      });

      const currentBrand = brandSnap.data() as Record<string, any>;
      await setDoc(
        brandRef,
        stripUndefined({
          ...currentBrand,
          ratingAvg,
          ratingCount,
          updatedAt: Date.now(),
        })
      );

      return res.json({ ratingAvg, ratingCount, userRating: rawRating });
    } catch (err) {
      console.error('[public/brands/:brandId/rate POST] error:', err);
      return res.status(500).json({ error: 'Não foi possível registrar sua avaliação agora.' });
    }
  });

  // Member Club: Get Selo Damas de Excelência course & progress (answer key NEVER sent)
  app.get('/api/club/excellence', requireMember, async (req: AuthedRequest, res) => {
    try {
      const memberId = req.memberDoc!.id;
      const [cfg, progSnap] = await Promise.all([
        loadExcellenceConfigDoc(),
        getDoc(doc(db, 'eventos_interesses', `${EXCELLENCE_PROGRESS_PREFIX}${memberId}`)),
      ]);

      const activeLessons = cfg.lessons
        .filter((l: any) => l?.active !== false && extractYoutubeVideoId(l?.youtubeVideoId || l?.youtubeUrl))
        .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));

      // Strip correctIndex before returning questions to members!
      const safeQuestions = cfg.questions.map((q: any) => ({
        id: cleanString(q?.id, 60),
        question: cleanString(q?.question, 400),
        options: Array.isArray(q?.options) ? q.options.map((o: any) => cleanString(o, 220)) : [],
      }));

      const progRaw = progSnap.exists() ? (progSnap.data() as Record<string, any>) : null;
      const progress = {
        memberId,
        watchedLessonIds: Array.isArray(progRaw?.watchedLessonIds) ? progRaw.watchedLessonIds : [],
        sealEarned: Boolean(progRaw?.sealEarned),
        sealEarnedAt: progRaw?.sealEarnedAt ? Number(progRaw.sealEarnedAt) : undefined,
        lastScore: progRaw?.lastScore !== undefined ? Number(progRaw.lastScore) : undefined,
        attempts: Number(progRaw?.attempts) || 0,
        manualGrant: Boolean(progRaw?.manualGrant),
        updatedAt: Number(progRaw?.updatedAt) || Date.now(),
      };

      return res.json({
        config: {
          enabled: cfg.enabled,
          sealName: cfg.sealName,
          sealImage: cfg.sealImage,
          introText: cfg.introText,
          passingScore: cfg.passingScore,
          lessons: activeLessons,
          questions: safeQuestions,
        },
        progress,
      });
    } catch (err) {
      console.error('[club/excellence GET] error:', err);
      return res.status(500).json({ error: 'Erro ao carregar o Selo Damas de Excelência.' });
    }
  });

  // Member Club: Mark lesson as watched after verified full playback
  app.post('/api/club/excellence/watch', requireMember, async (req: AuthedRequest, res) => {
    try {
      const memberId = req.memberDoc!.id;
      const lessonId = cleanString(req.body?.lessonId, 80);
      const watchedSeconds = Number(req.body?.watchedSeconds);
      const durationSeconds = Number(req.body?.durationSeconds);

      if (!lessonId) {
        return res.status(400).json({ error: 'Aula inválida.' });
      }
      if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
        return res.status(400).json({ error: 'Duração da aula não identificada.' });
      }
      if (!Number.isFinite(watchedSeconds) || watchedSeconds < durationSeconds * 0.85) {
        return res.status(400).json({
          error: 'Assista ao vídeo completo (sem pular) para liberar a conclusão desta aula.',
        });
      }

      const cfg = await loadExcellenceConfigDoc();
      const validLesson = cfg.lessons.find((l: any) => l?.id === lessonId && l?.active !== false);
      if (!validLesson) {
        return res.status(404).json({ error: 'Aula não encontrada.' });
      }

      const progRef = doc(db, 'eventos_interesses', `${EXCELLENCE_PROGRESS_PREFIX}${memberId}`);
      const progSnap = await getDoc(progRef);
      const current = progSnap.exists() ? (progSnap.data() as Record<string, any>) : {};
      const watchedSet = new Set<string>(
        Array.isArray(current.watchedLessonIds) ? current.watchedLessonIds : []
      );
      watchedSet.add(lessonId);

      const updatedProgress = stripUndefined({
        kind: 'excellence_progress',
        memberId,
        watchedLessonIds: Array.from(watchedSet),
        sealEarned: Boolean(current.sealEarned),
        sealEarnedAt: current.sealEarnedAt ? Number(current.sealEarnedAt) : undefined,
        lastScore: current.lastScore !== undefined ? Number(current.lastScore) : undefined,
        attempts: Number(current.attempts) || 0,
        manualGrant: Boolean(current.manualGrant),
        updatedAt: Date.now(),
      });

      // If there are NO quiz questions configured, completing all active lessons can grant the seal directly
      const activeLessonIds = cfg.lessons
        .filter((l: any) => l?.active !== false)
        .map((l: any) => l.id);
      const allWatched =
        activeLessonIds.length > 0 && activeLessonIds.every((id: string) => watchedSet.has(id));
      if (allWatched && cfg.questions.length === 0 && !updatedProgress.sealEarned) {
        updatedProgress.sealEarned = true;
        updatedProgress.sealEarnedAt = Date.now();
        await syncExcellenceSealOnMemberBrands(memberId, true, updatedProgress.sealEarnedAt);
      }

      await setDoc(progRef, updatedProgress);
      return res.json({ progress: updatedProgress });
    } catch (err) {
      console.error('[club/excellence/watch POST] error:', err);
      return res.status(500).json({ error: 'Erro ao registrar conclusão da aula.' });
    }
  });

  // Member Club: Submit quiz answers (graded strictly server-side)
  app.post('/api/club/excellence/quiz', requireMember, async (req: AuthedRequest, res) => {
    try {
      const memberId = req.memberDoc!.id;
      const submittedAnswers =
        req.body?.answers && typeof req.body.answers === 'object'
          ? (req.body.answers as Record<string, unknown>)
          : {};

      const cfg = await loadExcellenceConfigDoc();
      if (cfg.questions.length === 0) {
        return res.status(400).json({ error: 'Nenhuma pergunta cadastrada no questionário ainda.' });
      }

      const progRef = doc(db, 'eventos_interesses', `${EXCELLENCE_PROGRESS_PREFIX}${memberId}`);
      const progSnap = await getDoc(progRef);
      const current = progSnap.exists() ? (progSnap.data() as Record<string, any>) : {};
      const watchedSet = new Set<string>(
        Array.isArray(current.watchedLessonIds) ? current.watchedLessonIds : []
      );

      const activeLessonIds = cfg.lessons
        .filter((l: any) => l?.active !== false)
        .map((l: any) => l.id);
      const missingLessons = activeLessonIds.filter((id: string) => !watchedSet.has(id));
      if (missingLessons.length > 0) {
        return res.status(400).json({
          error: `Você ainda precisa assistir ${missingLessons.length} aula(s) completa(s) antes de enviar o questionário.`,
        });
      }

      let correctCount = 0;
      for (const q of cfg.questions) {
        const chosen = Number(submittedAnswers[q.id]);
        if (Number.isInteger(chosen) && chosen === Number(q.correctIndex)) {
          correctCount++;
        }
      }

      const totalQuestions = cfg.questions.length;
      const score = Math.round((correctCount / totalQuestions) * 100);
      const passed = score >= cfg.passingScore;
      const now = Date.now();
      const sealEarned = Boolean(current.sealEarned || passed);
      const sealEarnedAt = current.sealEarnedAt
        ? Number(current.sealEarnedAt)
        : passed
          ? now
          : undefined;

      const updatedProgress = stripUndefined({
        kind: 'excellence_progress',
        memberId,
        watchedLessonIds: Array.from(watchedSet),
        sealEarned,
        sealEarnedAt,
        lastScore: score,
        attempts: (Number(current.attempts) || 0) + 1,
        manualGrant: Boolean(current.manualGrant),
        updatedAt: now,
      });

      await setDoc(progRef, updatedProgress);

      if (passed) {
        await syncExcellenceSealOnMemberBrands(memberId, true, sealEarnedAt);
      }

      return res.json({
        passed,
        score,
        correctCount,
        totalQuestions,
        passingScore: cfg.passingScore,
        progress: updatedProgress,
      });
    } catch (err) {
      console.error('[club/excellence/quiz POST] error:', err);
      return res.status(500).json({ error: 'Erro ao corrigir questionário.' });
    }
  });

  // Admin: Get & Save 6 Vitrine Sponsors
  app.get('/api/admin/vitrine-sponsors', requireAdmin, async (_req, res) => {
    try {
      const snap = await getDoc(doc(db, 'eventos_interesses', VITRINE_SPONSORS_DOC_ID));
      if (!snap.exists()) {
        return res.json({ sponsors: buildDefaultVitrineSponsors(), showEmptySlots: true });
      }
      const data = snap.data() as Record<string, any>;
      const list = Array.isArray(data.sponsors) ? data.sponsors : buildDefaultVitrineSponsors();
      const normalized = Array.from({ length: 6 }, (_, idx) => {
        const s = list[idx] || {};
        return {
          id: cleanString(s.id, 40) || `vit_spon_${idx + 1}`,
          slotNumber: idx + 1,
          name: cleanString(s.name, 80),
          image: cleanImageValue(s.image, 140_000),
          url: sanitizeExternalUrl(cleanString(s.url, 400)),
          startDateBr: cleanString(s.startDateBr, 20),
          endDateBr: cleanString(s.endDateBr, 20),
          active: s.active !== false,
          updatedAt: Number(s.updatedAt) || undefined,
        };
      });
      return res.json({
        sponsors: normalized,
        showEmptySlots: data.showEmptySlots !== false,
      });
    } catch (err) {
      console.error('[admin/vitrine-sponsors GET] error:', err);
      return res.status(500).json({ error: 'Erro ao carregar patrocinadores da Vitrine.' });
    }
  });

  app.put('/api/admin/vitrine-sponsors', requireAdmin, async (req, res) => {
    try {
      const rawList = Array.isArray(req.body?.sponsors) ? req.body.sponsors : [];
      const showEmptySlots = req.body?.showEmptySlots !== false;
      const now = Date.now();
      const sponsors = Array.from({ length: 6 }, (_, idx) => {
        const s = rawList[idx] || {};
        return stripUndefined({
          id: cleanString(s.id, 40) || `vit_spon_${idx + 1}`,
          slotNumber: idx + 1,
          name: cleanString(s.name, 80),
          image: cleanImageValue(s.image, 140_000),
          url: sanitizeExternalUrl(cleanString(s.url, 400)),
          startDateBr: cleanString(s.startDateBr, 20),
          endDateBr: cleanString(s.endDateBr, 20),
          active: s.active !== false,
          updatedAt: now,
        });
      });

      const payload = {
        kind: 'vitrine_sponsors',
        sponsors,
        showEmptySlots,
        updatedAt: now,
      };
      const byteSize = Buffer.byteLength(JSON.stringify(payload), 'utf8');
      if (byteSize > 950_000) {
        return res.status(400).json({
          error: 'As imagens dos patrocinadores ficaram muito grandes. Envie imagens mais leves.',
        });
      }

      await setDoc(doc(db, 'eventos_interesses', VITRINE_SPONSORS_DOC_ID), payload);
      return res.json({ sponsors, showEmptySlots });
    } catch (err) {
      console.error('[admin/vitrine-sponsors PUT] error:', err);
      return res.status(500).json({ error: 'Erro ao salvar patrocinadores da Vitrine.' });
    }
  });

  // Admin: Get & Save Selo Damas de Excelência config (lessons, quiz, seal artwork) + member statuses
  app.get('/api/admin/excellence', requireAdmin, async (_req, res) => {
    try {
      const [cfg, allSnap] = await Promise.all([
        loadExcellenceConfigDoc(),
        getDocs(collection(db, 'eventos_interesses')),
      ]);
      const memberProgresses = allSnap.docs
        .filter((d) => d.id.startsWith(EXCELLENCE_PROGRESS_PREFIX))
        .map((d) => d.data());
      return res.json({ config: cfg, memberProgresses });
    } catch (err) {
      console.error('[admin/excellence GET] error:', err);
      return res.status(500).json({ error: 'Erro ao carregar configurações do Selo de Excelência.' });
    }
  });

  app.put('/api/admin/excellence', requireAdmin, async (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, any>;
      const rawLessons = Array.isArray(body.lessons) ? body.lessons : [];
      const lessons = rawLessons
        .slice(0, 30)
        .map((l: any, idx: number) => {
          const youtubeUrl = cleanString(l?.youtubeUrl, 300);
          const youtubeVideoId = extractYoutubeVideoId(youtubeUrl || cleanString(l?.youtubeVideoId, 40));
          return stripUndefined({
            id: cleanString(l?.id, 60) || generateId('aula'),
            title: cleanString(l?.title, 140),
            description: cleanString(l?.description, 400) || undefined,
            youtubeUrl: youtubeVideoId
              ? `https://www.youtube.com/watch?v=${youtubeVideoId}`
              : youtubeUrl,
            youtubeVideoId,
            order: idx,
            active: l?.active !== false,
          });
        })
        .filter((l: any) => l.title && l.youtubeVideoId);

      const rawQuestions = Array.isArray(body.questions) ? body.questions : [];
      const questions = rawQuestions
        .slice(0, 40)
        .map((q: any) => {
          const options = Array.isArray(q?.options)
            ? q.options.map((o: any) => cleanString(o, 220)).filter(Boolean).slice(0, 5)
            : [];
          const rawCorrect = Number(q?.correctIndex);
          const correctIndex =
            Number.isInteger(rawCorrect) && rawCorrect >= 0 && rawCorrect < options.length
              ? rawCorrect
              : 0;
          return {
            id: cleanString(q?.id, 60) || generateId('perg'),
            question: cleanString(q?.question, 400),
            options,
            correctIndex,
          };
        })
        .filter((q: any) => q.question && q.options.length >= 2);

      const passingScore = Number.isFinite(Number(body.passingScore))
        ? Math.min(100, Math.max(50, Math.round(Number(body.passingScore))))
        : 85;

      const config = stripUndefined({
        kind: 'excellence_config',
        enabled: body.enabled !== false,
        sealName: cleanString(body.sealName, 80) || 'Selo Damas de Excelência',
        sealImage: cleanImageValue(body.sealImage, 160_000),
        introText: cleanString(body.introText, 600),
        passingScore,
        lessons,
        questions,
        updatedAt: Date.now(),
      });

      await setDoc(doc(db, 'eventos_interesses', EXCELLENCE_CONFIG_DOC_ID), config);
      return res.json({ config });
    } catch (err) {
      console.error('[admin/excellence PUT] error:', err);
      return res.status(500).json({ error: 'Erro ao salvar configurações do Selo de Excelência.' });
    }
  });

  // Admin: Manually grant or revoke Selo Damas de Excelência for a member
  app.post('/api/admin/excellence/members/:memberId/seal', requireAdmin, async (req, res) => {
    try {
      const memberId = cleanString(req.params.memberId, 100);
      const granted = Boolean(req.body?.granted);
      if (!memberId) {
        return res.status(400).json({ error: 'Membra inválida.' });
      }

      const progRef = doc(db, 'eventos_interesses', `${EXCELLENCE_PROGRESS_PREFIX}${memberId}`);
      const progSnap = await getDoc(progRef);
      const current = progSnap.exists() ? (progSnap.data() as Record<string, any>) : {};
      const now = Date.now();

      const updated = stripUndefined({
        kind: 'excellence_progress',
        memberId,
        watchedLessonIds: Array.isArray(current.watchedLessonIds) ? current.watchedLessonIds : [],
        sealEarned: granted,
        sealEarnedAt: granted ? Number(current.sealEarnedAt) || now : undefined,
        lastScore: current.lastScore !== undefined ? Number(current.lastScore) : undefined,
        attempts: Number(current.attempts) || 0,
        manualGrant: granted,
        updatedAt: now,
      });

      await setDoc(progRef, updated);
      await syncExcellenceSealOnMemberBrands(memberId, granted, updated.sealEarnedAt);

      return res.json({ progress: updated });
    } catch (err) {
      console.error('[admin/excellence/members/:memberId/seal POST] error:', err);
      return res.status(500).json({ error: 'Erro ao atualizar selo da membra.' });
    }
  });

  // Never let unknown /api/* requests fall through to index.html
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'Rota de API não encontrada.' });
  });

  return app;
}

const app = createApiApp();
export default app;
