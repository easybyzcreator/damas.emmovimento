export type AppRoute =
  | 'vitrine'
  | 'site'
  | 'clube'
  | 'admin'
  | 'contrato'
  | 'links'
  | 'querofazerparte'
  | 'beneficiosassociadosdamas';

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
  // Questionário dinâmico ("Quero fazer parte do grupo")
  joinQuestionnaireWhatsapp?: string;
  joinQuestionnaireTitle?: string;
  joinQuestionnaireIntro?: string;
  joinQuestionnaireQuestions?: QuestionnaireQuestion[];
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
  // Projeto Associado Damas (seção editável no /site)
  associadoEnabled?: boolean;
  associadoBadge?: string;
  associadoTitle?: string;
  associadoIntro?: string;
  associadoSupplierTitle?: string;
  associadoSupplierText?: string;
  associadoMemberTitle?: string;
  associadoMemberText?: string;
  associadoCtaLabel?: string;
  associadoCtaUrl?: string;
  // Idealizadora (Jaque) + Parceiro Easy Byz + FAQ + Música Ambiente (editáveis no /site)
  founderEnabled?: boolean;
  founderKicker?: string;
  founderName?: string;
  founderRole?: string;
  founderBio?: string;
  founderQuote?: string;
  founderImage?: string;
  founderInstagram?: string;
  founderWhatsapp?: string;
  partnerEnabled?: boolean;
  partnerLabel?: string;
  partnerName?: string;
  partnerText?: string;
  partnerLogo?: string;
  partnerUrl?: string;
  partnerCtaLabel?: string;
  siteFaqEnabled?: boolean;
  siteFaqItems?: SiteFaqItem[];
  siteMusicEnabled?: boolean;
  siteMusicUrl?: string;
  // Logos dos 2 cards flutuantes no manifesto do /site + Rodapé completo do /site
  siteManifestoLeftBrandId?: string;
  siteManifestoRightBrandId?: string;
  siteFooterDescription?: string;
  siteFooterEmail?: string;
  siteFooterCity?: string;
  siteFooterFacebookUrl?: string;
  siteFooterYoutubeUrl?: string;
  siteFooterLinkedinUrl?: string;
  siteFooterTiktokUrl?: string;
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
  // 12 espaços de Logo em Destaque no /site (2 linhas de 6) e no /links (4 linhas de 3)
  bioSponsors?: BioSponsorSlot[];
  // Links de checkout (Asaas) dos planos e anúncios na página /querofazerparte
  salesPlanLinks?: SalesPlanLinks;
}

export interface SalesPlanLinks {
  comunidade?: string;
  comunidadeAssociado?: string;
  somenteAssociado?: string;
  logoDestaque?: string;
  anuncioP?: string;
  anuncioM?: string;
  anuncioG?: string;
}

export interface BioSponsorSlot {
  id: string;
  name?: string;
  logo?: string;
  url?: string;
  brandId?: string;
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
  ratingAvg?: number;
  ratingCount?: number;
  excellenceSeal?: boolean;
  excellenceSealEarnedAt?: number;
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
  brandIds?: string[];
  brandName?: string;
  referredBy?: string;
  notes?: string;
  opportunities?: MemberOpportunities;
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
  questionnaireAnswers?: QuestionnaireAnswer[];
  status: PreRegistrationStatus;
  createdAt: number;
  reviewedAt?: number;
}

export type QuestionnaireQuestionType = 'text' | 'textarea' | 'select' | 'checkbox';

export interface QuestionnaireQuestion {
  id: string;
  label: string;
  type: QuestionnaireQuestionType;
  placeholder?: string;
  options?: string[];
  required: boolean;
  active: boolean;
}

export interface QuestionnaireAnswer {
  questionId: string;
  label: string;
  answer: string;
}

export interface MemberOpportunities {
  interestedLivesPodcasts: boolean;
  interestedSupplierAssociado: boolean;
  supplierContribution: string;
  interestedInPersonEvents: boolean;
  interestedSponsor: boolean;
  updatedAt?: number;
}

export interface MemberSessionInfo {
  memberId: string;
  name: string;
  whatsapp: string;
  status: MemberStatus;
  subscriptionStatus: SubscriptionStatus;
  brandId: string;
  brandIds?: string[];
}

export type ContractStatus = 'aguardando_assinatura' | 'assinado' | 'cancelado';

export type ContractPeriodicity = 'mensal' | 'trimestral' | 'semestral' | 'anual';

export type ContractPlanKey =
  | 'comunidade'
  | 'comunidade_associado'
  | 'somente_associado'
  | 'personalizado';

export type StandardContractPlanKey = Exclude<ContractPlanKey, 'personalizado'>;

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
  planClauses?: Partial<Record<StandardContractPlanKey, string>>;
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
  // Fluxo venda direta -> contrato -> Asaas
  origin?: 'admin' | 'sales_page';
  checkoutUrl?: string;
  // Preparação Asaas (Fase 2)
  memberId?: string;
  asaasSyncStatus: 'pendente' | 'pronto' | 'sincronizado';
  asaasCustomerId?: string;
  asaasSubscriptionId?: string;
  adminNotes?: string;
  createdAt: number;
  updatedAt: number;
}

// =========================================================================
// SITE INSTITUCIONAL — BLOG / MATÉRIAS & ANÚNCIOS COMERCIAIS (P / M / G)
// =========================================================================

export interface SiteArticleLink {
  label: string;
  url: string;
}

export interface SiteArticle {
  id: string;
  title: string;
  category: string; // Ex: Entrevista, Matéria, Novidade, Dica
  subtitle?: string;
  author?: string;
  coverImage?: string;
  content: string;
  links: SiteArticleLink[];
  publishedAtBr: string; // DD/MM/AAAA
  active: boolean;
  featured?: boolean; // Destaque em 1º lugar no /site
  createdAt: number;
  updatedAt: number;
}

export type SiteAdSize = 'pequeno' | 'medio' | 'grande';

export interface SiteAd {
  id: string;
  advertiserName: string;
  size: SiteAdSize;
  image: string;
  description: string;
  ctaLabel: string;
  ctaUrl: string;
  startDateBr: string; // DD/MM/AAAA
  endDateBr: string; // DD/MM/AAAA
  // Campos comerciais internos — NUNCA exibidos no /site público
  monthlyValue?: number;
  installmentsCount?: number; // padrão 12 parcelas
  paymentDueDay?: number;
  active: boolean;
  order: number;
  createdAt: number;
  updatedAt: number;
}

export interface SiteAdPaymentRecord {
  id: string;
  adId: string;
  advertiserName: string;
  adSize: SiteAdSize;
  installmentNumber: number; // ex: 1..12
  installmentsTotal: number; // padrão 12
  dateBr: string; // DD/MM/AAAA
  receivedAt: number; // UTC ms at noon BRT
  amount: number;
  damasShare: number; // 90%
  easyByzShare: number; // 10%
  paymentMethod: PaymentMethodType;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface SiteAdSettlementRecord {
  id: string;
  monthKey: string; // YYYY-MM
  monthLabel: string; // Ex: Dezembro / 2026
  paymentsCount: number;
  totalAmount: number;
  damasTotal: number; // 90%
  easyByzTotal: number; // 10%
  paidAt: number;
  notes?: string;
}

export interface SiteTestimonial {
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

export interface SiteFaqItem {
  id: string;
  question: string;
  answer: string;
  active: boolean;
}

// =========================================================================
// CATÁLOGO DE BENEFÍCIOS DO ASSOCIADO DAMAS (/beneficiosassociadosdamas)
// =========================================================================

export interface AssociadoBenefitPartner {
  id: string;
  businessName: string;
  professionalName?: string;
  category: string;
  benefitHeadline: string; // Ex: "15% OFF em todos os procedimentos"
  benefitDetails?: string;
  howToUse?: string; // Ex: "Apresentar confirmação de Associada ativa no agendamento"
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

// =========================================================================
// ETAPA 2: 6 PATROCINADORES DA VITRINE + SELO DAMAS DE EXCELÊNCIA
// =========================================================================

export interface VitrineSponsorSlot {
  id: string;
  slotNumber: number; // 1..6
  name?: string;
  image: string;
  url: string;
  startDateBr?: string; // DD/MM/AAAA
  endDateBr?: string; // DD/MM/AAAA
  active: boolean;
  updatedAt?: number;
}

export interface ExcellenceLesson {
  id: string;
  title: string;
  description?: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  order: number;
  active: boolean;
}

export interface ExcellenceQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex?: number; // Presente apenas no Admin; nunca enviado à membra
}

export interface ExcellenceConfig {
  enabled: boolean;
  sealName: string;
  sealImage?: string;
  introText?: string;
  passingScore: number; // 50..100 (padrão 80)
  lessons: ExcellenceLesson[];
  questions: ExcellenceQuizQuestion[];
  updatedAt?: number;
}

export interface MemberExcellenceProgress {
  memberId: string;
  watchedLessonIds: string[];
  sealEarned: boolean;
  sealEarnedAt?: number;
  lastScore?: number;
  attempts: number;
  manualGrant?: boolean;
  updatedAt: number;
}

