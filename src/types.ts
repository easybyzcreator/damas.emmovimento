export type AppRoute = 'vitrine' | 'site' | 'clube' | 'admin' | 'contrato';

export type MemberStatus = 'ativo' | 'pausado' | 'inadimplente';

export type SubscriptionStatus = 'em_dia' | 'pendente' | 'inadimplente' | 'isenta';

export type ServiceMode = 'presencial' | 'online' | 'ambos';

export type PreRegistrationOrigin = 'externo' | 'indicacao';

export type PreRegistrationStatus = 'pendente' | 'aprovado' | 'arquivado';

export type PageBackgroundMode = 'inherit' | 'none' | 'custom';

export interface PageThemeOverride {
  enabled?: boolean;
  backgroundMode?: PageBackgroundMode;
  backgroundImage?: string;
  darkMode?: boolean;
  primaryColor?: string;
  buttonColor?: string;
  glassColor?: string;
  textColor?: string;
  brandTextColor?: string;
  categoryTextColor?: string;
  detailsColor?: string;
}

export interface CommunitySettings {
  brandName: string;
  slogan: string;
  slug: string;
  logo: string;
  backgroundImage: string;
  primaryColor: string;
  buttonColor: string;
  glassColor: string;
  textColor: string;
  categoryTextColor?: string;
  brandTextColor?: string;
  priceColor?: string;
  detailsColor?: string;
  darkMode?: boolean;
  pageThemes?: Partial<Record<AppRoute, PageThemeOverride>>;
  adminWhatsapp?: string;
  instagramUrl?: string;
  whatsappGroupUrl?: string;
  // Site institucional editable fields
  siteHeroBadge?: string;
  siteHeroTitle?: string;
  siteHeroSubtitle?: string;
  siteAboutTitle?: string;
  siteAboutText?: string;
  siteMembersCountLabel?: string;
  sitePillarsTitle?: string;
  siteCtaTitle?: string;
  siteCtaText?: string;
  // Tela de Boas-Vindas (Intro estilo #order)
  introEnabled?: boolean;
  introTitle?: string;
  introSubtitle?: string;
  introDescription?: string;
  introButtonText?: string;
  introBottomText?: string;
  // Vitrine pública editable fields
  showcaseSubtitle?: string;
  showcaseJoinLabel?: string;
  // Footer compatibility
  footerButtonsEnabled?: boolean;
  footerBtn1Enabled?: boolean;
  footerBtn1Label?: string;
  footerBtn1Image?: string;
  footerBtn2Enabled?: boolean;
  footerBtn2Label?: string;
  footerBtn2Image?: string;
  // Asaas Phase 2 metadata (no secret keys ever stored here)
  asaasMonthlyPrice?: number;
  asaasToleranceDays?: number;
  asaasEnabled?: boolean;
  // Controle Financeiro & Comissões (ciclo dia 24 -> 24, pagamento dia 25)
  commissionRate?: number;
  asaasFee1?: number;
  asaasFee2?: number;
  commissionBeneficiary?: string;
  commissionPixKey?: string;
  commissionPayouts?: CommissionPayoutRecord[];
}

export type PaymentMethodType = 'pix' | 'boleto' | 'cartao' | 'dinheiro' | 'outro';

export interface FinancialPayment {
  id: string;
  memberId: string;
  memberName: string;
  brandName: string;
  dateBr: string; // DD/MM/AAAA
  receivedAt: number; // UTC ms at noon BRT for reliable date range filtering
  grossAmount: number;
  asaasFee1: number; // default R$ 1,99
  asaasFee2: number; // default R$ 0,99
  netAmount: number;
  paymentMethod: PaymentMethodType;
  source: 'manual' | 'asaas';
  asaasPaymentId?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CommissionPayoutRecord {
  id: string;
  cycleKey: string; // YYYY-MM (refers to payout month, e.g. 2026-04 -> 24/03 a 24/04, pago dia 25/04)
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

export type Settings = CommunitySettings;

export interface BusinessCategory {
  id: string;
  title: string;
  icon?: string;
  order: number;
  active: boolean;
}

export interface BrandProfile {
  id: string;
  memberId: string;
  brandName: string;
  ownerName: string;
  categoryId: string;
  categoryName?: string;
  bio: string;
  keywords: string[];
  servicesSummary: string;
  city: string;
  serviceMode: ServiceMode;
  whatsapp: string;
  instagram?: string;
  website?: string;
  logo: string; // 1080x1080 WebP
  active: boolean;
  featured?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface MemberRecord {
  id: string;
  name: string;
  whatsapp: string;
  whatsappNormalized: string;
  email?: string;
  address?: string;
  accessCode: string; // 6-char/digit PIN managed by admin
  status: MemberStatus;
  subscriptionStatus: SubscriptionStatus;
  asaasCustomerId?: string;
  asaasSubscriptionId?: string;
  asaasInvoiceUrl?: string;
  brandId: string;
  brandName?: string;
  referredBy?: string;
  notes?: string;
  joinedAt: number;
  updatedAt: number;
}

export interface DailyShowcasePost {
  id: string;
  memberId: string;
  brandId: string;
  brandName: string;
  ownerName: string;
  categoryName: string;
  whatsapp: string;
  avatar: string; // Brand logo 1080x1080 WebP
  text: string;
  linkUrl?: string;
  images: string[]; // Up to 5 WebP 1080x1080 images
  createdAt: number;
  updatedAt: number;
  expiresAt: number; // createdAt + 24h
}

export interface CommunityEvent {
  id: string;
  title: string;
  description: string;
  dateBr: string; // DD/MM/AAAA
  timeBr: string; // HH:mm
  location: string;
  priceInfo?: string;
  maxSpots?: number;
  image?: string; // 1080x1080 WebP
  active: boolean;
  interestCount?: number;
  userInterested?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface EventInterest {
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

export interface PreRegistration {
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
  status: PreRegistrationStatus;
  createdAt: number;
  reviewedAt?: number;
}

export interface MemberSessionInfo {
  memberId: string;
  name: string;
  whatsapp: string;
  status: MemberStatus;
  subscriptionStatus: SubscriptionStatus;
  brandId: string;
}

export type ContractStatus = 'aguardando_assinatura' | 'assinado' | 'cancelado';

export type ContractPeriodicity = 'mensal' | 'trimestral' | 'semestral' | 'anual';

export interface ContractTemplate {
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
  updatedAt: number;
}

export interface ContractSignatureReceipt {
  hash: string;
  fullSha256: string;
  signedAt: number;
  signedAtBr: string;
  ipAddress: string;
  userAgent: string;
  validationNotice: string;
}

export interface ContractRecord {
  id: string;
  slug: string;
  status: ContractStatus;
  title: string;
  // 01. Contratada
  contractorName: string;
  contractorBrand: string;
  contractorDocument: string;
  contractorAddress: string;
  contractorContact: string;
  // 02. Contratante
  clientName: string;
  clientTradeName: string;
  clientCpfCnpj: string;
  clientBirthDate: string; // DD/MM/AAAA
  clientEmail: string;
  clientWhatsapp: string;
  clientAddress: string;
  // 03. Plano e valores
  serviceName: string;
  periodicity: ContractPeriodicity;
  periodicityLabel: string;
  monthlyValue: number;
  setupFee: number;
  billingDay: number;
  firstDueDateBr: string; // DD/MM/AAAA
  // Instruções e cláusulas (editáveis por contrato)
  activationInstructions: string;
  clausesText: string;
  // Assinatura eletrônica
  signedName?: string;
  signatureImage?: string;
  signatureMode?: 'drawn' | 'typed';
  acceptedTerms?: boolean;
  signatureReceipt?: ContractSignatureReceipt;
  // Preparação Asaas (Fase 2)
  memberId?: string;
  asaasSyncStatus: 'pendente' | 'pronto' | 'sincronizado';
  asaasCustomerId?: string;
  asaasSubscriptionId?: string;
  adminNotes?: string;
  createdAt: number;
  updatedAt: number;
}

