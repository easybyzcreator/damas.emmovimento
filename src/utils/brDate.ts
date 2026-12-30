export const BRAZIL_TZ = 'America/Sao_Paulo';
export const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

/**
 * Formats a timestamp (ms) into DD/MM/AAAA using Brasília time (America/Sao_Paulo).
 */
export function formatDateBR(timestampMs: number): string {
  if (!Number.isFinite(timestampMs)) return '';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: BRAZIL_TZ,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(timestampMs));
  } catch {
    return '';
  }
}

/**
 * Formats a timestamp (ms) into DD/MM/AAAA às HH:mm (Brasília time).
 */
export function formatDateTimeBR(timestampMs: number): string {
  if (!Number.isFinite(timestampMs)) return '';
  try {
    const datePart = formatDateBR(timestampMs);
    const timePart = new Intl.DateTimeFormat('pt-BR', {
      timeZone: BRAZIL_TZ,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(timestampMs));
    return `${datePart} às ${timePart}`;
  } catch {
    return '';
  }
}

/**
 * Formats remaining time until expiration (24h window) in a friendly PT-BR string.
 */
export function formatRemaining24h(expiresAt: number, nowMs: number = Date.now()): string {
  const diff = expiresAt - nowMs;
  if (diff <= 0) return 'Expirado';
  const totalMinutes = Math.ceil(diff / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours <= 0) return `${minutes}min restantes`;
  if (minutes === 0) return `${hours}h restantes`;
  return `${hours}h ${minutes}min restantes`;
}

/**
 * Converts HTML <input type="date"> value (YYYY-MM-DD) to DD/MM/AAAA.
 */
export function isoDateToBr(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((isoDate || '').trim());
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Converts DD/MM/AAAA to YYYY-MM-DD for <input type="date">.
 */
export function brDateToIso(brDate: string): string {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec((brDate || '').trim());
  if (!match) return '';
  return `${match[3]}-${match[2]}-${match[1]}`;
}

/**
 * Masks free typing into DD/MM/AAAA.
 */
export function maskDateBR(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/**
 * Checks whether a DD/MM/AAAA string is a real calendar date.
 */
export function isValidDateBR(brDate: string): boolean {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec((brDate || '').trim());
  if (!match) return false;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2100) {
    return false;
  }
  const dt = new Date(year, month - 1, day);
  return dt.getFullYear() === year && dt.getMonth() === month - 1 && dt.getDate() === day;
}

/**
 * Returns today's { day, month (0-11), year } in America/Sao_Paulo timezone.
 */
export function getTodayBrParts(): { day: number; month: number; year: number } {
  const formatted = formatDateBR(Date.now());
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(formatted);
  if (match) {
    return { day: Number(match[1]), month: Number(match[2]) - 1, year: Number(match[3]) };
  }
  const now = new Date();
  return { day: now.getDate(), month: now.getMonth(), year: now.getFullYear() };
}

/**
 * Masks free typing into 24-hour HH:mm (Brazilian time, never AM/PM).
 */
export function maskTime24h(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  let hh = Number(digits.slice(0, 2));
  let mm = Number(digits.slice(2));
  if (hh > 23) hh = 23;
  if (digits.length === 4 && mm > 59) mm = 59;
  const hhStr = String(hh).padStart(2, '0');
  const mmStr = digits.length === 4 ? String(mm).padStart(2, '0') : digits.slice(2);
  return `${hhStr}:${mmStr}`;
}

/**
 * Masks digits into Brazilian Real format with automatic comma (e.g. "8500" -> "R$ 85,00").
 */
export function maskCurrencyBRL(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^gratuito$/i.test(trimmed)) return 'Gratuito';
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  const cents = parseInt(digits.slice(0, 9), 10);
  if (!Number.isFinite(cents)) return '';
  const reais = (cents / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `R$ ${reais}`;
}

/**
 * Normalizes a Brazilian phone/WhatsApp number to digits only, ensuring country code 55.
 */
export function normalizePhoneBR(raw: string): string {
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

/**
 * Formats a Brazilian phone number for display: (11) 99999-9999.
 */
export function formatPhoneBR(raw: string): string {
  const normalized = normalizePhoneBR(raw);
  const local = normalized.startsWith('55') && normalized.length >= 12 ? normalized.slice(2) : normalized;
  if (local.length === 11) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  }
  if (local.length === 10) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  }
  return raw;
}

/**
 * Masks free typing into Brazilian phone format: (11) 99999-9999 or (11) 9999-9999.
 */
export function maskPhoneBR(raw: string): string {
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

/**
 * Builds a safe https://wa.me/ link with a pre-filled UTF-8 encoded message.
 */
export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizePhoneBR(phone);
  if (!normalized) return '#';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

/**
 * Validates and sanitizes an external URL (blocks javascript:, data:, etc.).
 */
export function sanitizeExternalUrl(raw?: string): string {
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

/**
 * Normalizes Instagram input (@handle or URL) to a safe https://instagram.com/... URL.
 */
export function buildInstagramUrl(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return sanitizeExternalUrl(trimmed);
  }
  const handle = trimmed.replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '');
  if (!handle) return '';
  return `https://instagram.com/${handle}`;
}

export function formatInstagramHandle(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const match = trimmed.match(/instagram\.com\/([a-zA-Z0-9._]+)/i);
  if (match) return `@${match[1]}`;
  const clean = trimmed.replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '');
  return clean ? `@${clean}` : '';
}

/**
 * Normalizes TikTok input (@handle or URL) to a safe https://www.tiktok.com/@... URL.
 */
export function buildTiktokUrl(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || /tiktok\.com/i.test(trimmed)) {
    return sanitizeExternalUrl(trimmed);
  }
  const handle = trimmed.replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '');
  if (!handle) return '';
  return `https://www.tiktok.com/@${handle}`;
}

/**
 * Normalizes text for accent-insensitive Brazilian Portuguese search.
 */
export function normalizeSearchText(text: string): string {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
