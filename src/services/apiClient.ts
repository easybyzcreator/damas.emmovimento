/**
 * API client holding Bearer session tokens strictly in JS memory (never localStorage/sessionStorage).
 */

let adminBearerToken: string | null = null;
let memberBearerToken: string | null = null;

export function setAdminToken(token: string | null) {
  adminBearerToken = token;
}

export function getAdminToken(): string | null {
  return adminBearerToken;
}

export function setMemberToken(token: string | null) {
  memberBearerToken = token;
}

export function getMemberToken(): string | null {
  return memberBearerToken;
}

export class ApiError extends Error {
  status: number;
  data?: any;

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  authRole?: 'admin' | 'member'
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (authRole === 'admin' && adminBearerToken) {
    headers.Authorization = `Bearer ${adminBearerToken}`;
  } else if (authRole === 'member' && memberBearerToken) {
    headers.Authorization = `Bearer ${memberBearerToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  let payload: any = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.error || `Erro na requisição (${response.status})`,
      response.status,
      payload
    );
  }

  return payload as T;
}

export const api = {
  // Public
  publicPreRegister: (data: Record<string, unknown>) =>
    requestJson<{ ok: boolean; id: string }>('/api/public/pre-register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  publicGetContract: (slug: string) =>
    requestJson<{ contract: any; brandLogo?: string; brandName?: string }>(
      `/api/public/contracts/${encodeURIComponent(slug)}`,
      { method: 'GET' }
    ),
  publicSignContract: (slug: string, data: Record<string, unknown>) =>
    requestJson<{ contract: any }>(
      `/api/public/contracts/${encodeURIComponent(slug)}/sign`,
      { method: 'POST', body: JSON.stringify(data) }
    ),
  publicSiteContent: () =>
    requestJson<{ articles: any[]; ads: any[]; testimonials: any[] }>('/api/public/site-content', {
      method: 'GET',
    }),

  // Admin auth
  adminAuthStatus: () =>
    requestJson<{ configured: boolean; source: string }>('/api/auth/admin/status'),
  adminClaim: (password: string) =>
    requestJson<{ token: string }>('/api/auth/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  adminLogin: (password: string) =>
    requestJson<{ token: string }>('/api/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  adminChangePassword: (newPassword: string) =>
    requestJson<{ ok: boolean }>(
      '/api/auth/admin/change-password',
      { method: 'POST', body: JSON.stringify({ newPassword }) },
      'admin'
    ),

  // Member auth & club
  memberLogin: (whatsapp: string, accessCode: string) =>
    requestJson<{ token: string; member: any }>('/api/auth/member/login', {
      method: 'POST',
      body: JSON.stringify({ whatsapp, accessCode }),
    }),
  clubFeed: () => requestJson<any>('/api/club/feed', { method: 'GET' }, 'member'),
  clubSaveDailyPost: (text: string, images: string[], linkUrl?: string, brandId?: string) =>
    requestJson<{ post: any }>(
      '/api/club/daily-post',
      {
        method: 'POST',
        body: JSON.stringify({
          text,
          images,
          linkUrl: linkUrl || '',
          brandId: brandId || '',
        }),
      },
      'member'
    ),
  clubDeleteDailyPost: (brandId?: string) =>
    requestJson<{ ok: boolean }>(
      brandId
        ? `/api/club/daily-post?brandId=${encodeURIComponent(brandId)}`
        : '/api/club/daily-post',
      { method: 'DELETE' },
      'member'
    ),
  clubSaveMyBrand: (data: Record<string, unknown>) =>
    requestJson<{ brand: any }>(
      '/api/club/my-brand',
      { method: 'PUT', body: JSON.stringify(data) },
      'member'
    ),
  clubToggleEventInterest: (eventId: string, note?: string) =>
    requestJson<{ interested: boolean }>(
      `/api/club/events/${encodeURIComponent(eventId)}/interest`,
      { method: 'POST', body: JSON.stringify({ note: note || '' }) },
      'member'
    ),
  clubSubmitReferral: (data: Record<string, unknown>) =>
    requestJson<{ ok: boolean; id: string }>(
      '/api/club/referrals',
      { method: 'POST', body: JSON.stringify(data) },
      'member'
    ),

  // Admin resources
  adminDashboard: () => requestJson<any>('/api/admin/dashboard', { method: 'GET' }, 'admin'),
  adminCreateMember: (data: Record<string, unknown>) =>
    requestJson<{ member: any; brand: any }>(
      '/api/admin/members',
      { method: 'POST', body: JSON.stringify(data) },
      'admin'
    ),
  adminUpdateMember: (memberId: string, data: Record<string, unknown>) =>
    requestJson<{ member: any; brand: any }>(
      `/api/admin/members/${encodeURIComponent(memberId)}`,
      { method: 'PATCH', body: JSON.stringify(data) },
      'admin'
    ),
  adminDeleteMember: (memberId: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/members/${encodeURIComponent(memberId)}`,
      { method: 'DELETE' },
      'admin'
    ),
  adminCreateMemberBrand: (memberId: string, data: Record<string, unknown>) =>
    requestJson<{ brand: any; member: any }>(
      `/api/admin/members/${encodeURIComponent(memberId)}/brands`,
      { method: 'POST', body: JSON.stringify(data) },
      'admin'
    ),
  adminUpdateMemberBrand: (memberId: string, brandId: string, data: Record<string, unknown>) =>
    requestJson<{ brand: any }>(
      `/api/admin/members/${encodeURIComponent(memberId)}/brands/${encodeURIComponent(brandId)}`,
      { method: 'PATCH', body: JSON.stringify(data) },
      'admin'
    ),
  adminDeleteMemberBrand: (memberId: string, brandId: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/members/${encodeURIComponent(memberId)}/brands/${encodeURIComponent(brandId)}`,
      { method: 'DELETE' },
      'admin'
    ),
  adminApprovePreReg: (id: string) =>
    requestJson<{ member: any; brand: any }>(
      `/api/admin/pre-registrations/${encodeURIComponent(id)}/approve`,
      { method: 'POST' },
      'admin'
    ),
  adminUpdatePreReg: (id: string, status: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/pre-registrations/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      'admin'
    ),
  adminDeletePreReg: (id: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/pre-registrations/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'admin'
    ),
  adminUpdateDailyPost: (postId: string, text: string, images: string[], linkUrl?: string) =>
    requestJson<{ post: any }>(
      `/api/admin/daily-posts/${encodeURIComponent(postId)}`,
      { method: 'PATCH', body: JSON.stringify({ text, images, linkUrl: linkUrl || '' }) },
      'admin'
    ),
  adminDeleteDailyPost: (postId: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/daily-posts/${encodeURIComponent(postId)}`,
      { method: 'DELETE' },
      'admin'
    ),
  adminCreatePayment: (data: Record<string, unknown>) =>
    requestJson<{ payment: any }>(
      '/api/admin/payments',
      { method: 'POST', body: JSON.stringify(data) },
      'admin'
    ),
  adminUpdatePayment: (memberId: string, paymentId: string, data: Record<string, unknown>) =>
    requestJson<{ payment: any }>(
      `/api/admin/payments/${encodeURIComponent(memberId)}/${encodeURIComponent(paymentId)}`,
      { method: 'PATCH', body: JSON.stringify(data) },
      'admin'
    ),
  adminDeletePayment: (memberId: string, paymentId: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/payments/${encodeURIComponent(memberId)}/${encodeURIComponent(paymentId)}`,
      { method: 'DELETE' },
      'admin'
    ),
  adminSaveFinancialConfig: (data: Record<string, unknown>) =>
    requestJson<{ ok: boolean; config: any }>(
      '/api/admin/financial-config',
      { method: 'PUT', body: JSON.stringify(data) },
      'admin'
    ),
  adminRecordCommissionPayout: (data: Record<string, unknown>) =>
    requestJson<{ payout: any; commissionPayouts: any[] }>(
      '/api/admin/commission-payouts',
      { method: 'POST', body: JSON.stringify(data) },
      'admin'
    ),
  adminDeleteCommissionPayout: (payoutId: string) =>
    requestJson<{ ok: boolean; commissionPayouts: any[] }>(
      `/api/admin/commission-payouts/${encodeURIComponent(payoutId)}`,
      { method: 'DELETE' },
      'admin'
    ),
  adminCreateEvent: (data: Record<string, unknown>) =>
    requestJson<{ event: any }>(
      '/api/admin/events',
      { method: 'POST', body: JSON.stringify(data) },
      'admin'
    ),
  adminUpdateEvent: (eventId: string, data: Record<string, unknown>) =>
    requestJson<{ event: any }>(
      `/api/admin/events/${encodeURIComponent(eventId)}`,
      { method: 'PATCH', body: JSON.stringify(data) },
      'admin'
    ),
  adminDeleteEvent: (eventId: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/events/${encodeURIComponent(eventId)}`,
      { method: 'DELETE' },
      'admin'
    ),
  adminDeleteInterest: (interestId: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/event-interests/${encodeURIComponent(interestId)}`,
      { method: 'DELETE' },
      'admin'
    ),
  adminSaveCategory: (data: Record<string, unknown>) =>
    requestJson<{ category: any }>(
      '/api/admin/categories',
      { method: 'POST', body: JSON.stringify(data) },
      'admin'
    ),
  adminDeleteCategory: (id: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/categories/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      'admin'
    ),
  adminSaveSettings: (data: Record<string, unknown>) =>
    requestJson<{ settings: any }>(
      '/api/admin/settings',
      { method: 'PUT', body: JSON.stringify(data) },
      'admin'
    ),

  // Admin Contracts
  adminListContracts: () =>
    requestJson<{ template: any; contracts: any[] }>('/api/admin/contracts', { method: 'GET' }, 'admin'),
  adminSaveContractTemplate: (data: Record<string, unknown>) =>
    requestJson<{ template: any }>(
      '/api/admin/contracts/template',
      { method: 'PUT', body: JSON.stringify(data) },
      'admin'
    ),
  adminCreateContract: (data: Record<string, unknown>) =>
    requestJson<{ contract: any }>(
      '/api/admin/contracts',
      { method: 'POST', body: JSON.stringify(data) },
      'admin'
    ),
  adminUpdateContract: (contractId: string, data: Record<string, unknown>) =>
    requestJson<{ contract: any }>(
      `/api/admin/contracts/${encodeURIComponent(contractId)}`,
      { method: 'PATCH', body: JSON.stringify(data) },
      'admin'
    ),
  adminDeleteContract: (contractId: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/contracts/${encodeURIComponent(contractId)}`,
      { method: 'DELETE' },
      'admin'
    ),

  // Admin Site Content (Blog/Matérias + Anúncios P/M/G + Depoimentos)
  adminListSiteContent: () =>
    requestJson<{ articles: any[]; ads: any[]; testimonials: any[] }>('/api/admin/site-content', {
      method: 'GET',
    }, 'admin'),
  adminCreateSiteArticle: (data: Record<string, unknown>) =>
    requestJson<{ article: any }>(
      '/api/admin/site-articles',
      { method: 'POST', body: JSON.stringify(data) },
      'admin'
    ),
  adminUpdateSiteArticle: (articleId: string, data: Record<string, unknown>) =>
    requestJson<{ article: any }>(
      `/api/admin/site-articles/${encodeURIComponent(articleId)}`,
      { method: 'PATCH', body: JSON.stringify(data) },
      'admin'
    ),
  adminDeleteSiteArticle: (articleId: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/site-articles/${encodeURIComponent(articleId)}`,
      { method: 'DELETE' },
      'admin'
    ),
  adminCreateSiteAd: (data: Record<string, unknown>) =>
    requestJson<{ ad: any }>(
      '/api/admin/site-ads',
      { method: 'POST', body: JSON.stringify(data) },
      'admin'
    ),
  adminUpdateSiteAd: (adId: string, data: Record<string, unknown>) =>
    requestJson<{ ad: any }>(
      `/api/admin/site-ads/${encodeURIComponent(adId)}`,
      { method: 'PATCH', body: JSON.stringify(data) },
      'admin'
    ),
  adminDeleteSiteAd: (adId: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/site-ads/${encodeURIComponent(adId)}`,
      { method: 'DELETE' },
      'admin'
    ),
  adminCreateSiteTestimonial: (data: Record<string, unknown>) =>
    requestJson<{ testimonial: any }>(
      '/api/admin/site-testimonials',
      { method: 'POST', body: JSON.stringify(data) },
      'admin'
    ),
  adminUpdateSiteTestimonial: (testimonialId: string, data: Record<string, unknown>) =>
    requestJson<{ testimonial: any }>(
      `/api/admin/site-testimonials/${encodeURIComponent(testimonialId)}`,
      { method: 'PATCH', body: JSON.stringify(data) },
      'admin'
    ),
  adminDeleteSiteTestimonial: (testimonialId: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/site-testimonials/${encodeURIComponent(testimonialId)}`,
      { method: 'DELETE' },
      'admin'
    ),

  // Admin Site Ads Finance (Comissão 90% Damas / 10% Easy Byz · Planos 12x)
  adminGetAdFinance: () =>
    requestJson<{ ads: any[]; payments: any[]; settlements: any[] }>(
      '/api/admin/ad-finance',
      { method: 'GET' },
      'admin'
    ),
  adminCreateAdPayment: (data: Record<string, unknown>) =>
    requestJson<{ payment: any }>(
      '/api/admin/ad-finance/payments',
      { method: 'POST', body: JSON.stringify(data) },
      'admin'
    ),
  adminDeleteAdPayment: (paymentId: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/ad-finance/payments/${encodeURIComponent(paymentId)}`,
      { method: 'DELETE' },
      'admin'
    ),
  adminCreateAdSettlement: (data: Record<string, unknown>) =>
    requestJson<{ settlement: any }>(
      '/api/admin/ad-finance/settlements',
      { method: 'POST', body: JSON.stringify(data) },
      'admin'
    ),
  adminDeleteAdSettlement: (settlementId: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/ad-finance/settlements/${encodeURIComponent(settlementId)}`,
      { method: 'DELETE' },
      'admin'
    ),
};
