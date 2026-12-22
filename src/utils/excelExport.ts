import * as XLSX from 'xlsx';
import { BrandProfile, MemberRecord } from '../types';

function safeCell(value?: string | null): string {
  const cleaned = String(value ?? '').trim();
  if (!cleaned) return '';
  // Guard against spreadsheet formula injection (=, +, -, @, tab, CR) while keeping normal phone formats safe
  if (/^[=+\-@\t\r]/.test(cleaned)) {
    return `'${cleaned}`;
  }
  return cleaned;
}

function formatStatusLabel(status?: string): string {
  if (status === 'ativo') return 'Ativo';
  if (status === 'pausado') return 'Pausado';
  if (status === 'inadimplente') return 'Inadimplente';
  return status || '';
}

function formatSubStatusLabel(status?: string): string {
  if (status === 'em_dia') return 'Em dia';
  if (status === 'pendente') return 'Pendente';
  if (status === 'inadimplente') return 'Inadimplente';
  if (status === 'isenta') return 'Isenta';
  return status || '';
}

function formatServiceModeLabel(mode?: string): string {
  if (mode === 'presencial') return 'Presencial';
  if (mode === 'online') return 'Online';
  if (mode === 'ambos') return 'Presencial e Online';
  return '';
}

function buildAutoColumnWidths(rows: Record<string, string>[]): { wch: number }[] {
  if (rows.length === 0) return [];
  const headers = Object.keys(rows[0]);
  return headers.map((header) => {
    let maxLen = header.length;
    for (const row of rows) {
      const len = String(row[header] || '').length;
      if (len > maxLen) maxLen = len;
    }
    return { wch: Math.min(Math.max(maxLen + 3, 14), 48) };
  });
}

function downloadWorkbook(rows: Record<string, string>[], sheetName: string, filename: string) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = buildAutoColumnWidths(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, filename);
}

function getTodaySlug(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Full contact spreadsheet for Admin Panel (includes personal email and address).
 */
export function exportAdminContactsExcel(members: MemberRecord[], brands: BrandProfile[]): number {
  const brandByMemberId = new Map<string, BrandProfile>();
  for (const b of brands) {
    brandByMemberId.set(b.memberId, b);
  }

  const rows = members.map((member) => {
    const brand = brandByMemberId.get(member.id);
    return {
      Nome: safeCell(member.name),
      'Empresa / Marca': safeCell(brand?.brandName || member.brandName),
      'Telefone / WhatsApp': safeCell(member.whatsapp),
      'E-mail': safeCell(member.email),
      'Endereço': safeCell(member.address),
      Cidade: safeCell(brand?.city),
      'Área de Atuação': safeCell(brand?.categoryName),
      Instagram: safeCell(brand?.instagram),
      Site: safeCell(brand?.website),
      Status: formatStatusLabel(member.status),
      Mensalidade: formatSubStatusLabel(member.subscriptionStatus),
      'Lives / Podcasts': member.opportunities?.interestedLivesPodcasts ? 'Sim' : 'Não',
      'Fornecedora Associado Damas': member.opportunities?.interestedSupplierAssociado ? 'Sim' : 'Não',
      'Benefício Fornecedora': safeCell(member.opportunities?.supplierContribution),
      'Eventos Presenciais': member.opportunities?.interestedInPersonEvents ? 'Sim' : 'Não',
      'Apoiadora / Patrocinadora': member.opportunities?.interestedSponsor ? 'Sim' : 'Não',
    };
  });

  if (rows.length === 0) return 0;

  downloadWorkbook(
    rows,
    'Contatos Completo',
    `contatos-damas-em-movimento-completo-${getTodaySlug()}.xlsx`
  );
  return rows.length;
}

/**
 * Commercial-only contact spreadsheet for Members Club (LGPD-safe: excludes personal email/address).
 */
export function exportClubContactsExcel(brands: BrandProfile[]): number {
  const rows = brands.map((brand) => ({
    Nome: safeCell(brand.ownerName),
    'Empresa / Marca': safeCell(brand.brandName),
    'Telefone / WhatsApp': safeCell(brand.whatsapp),
    Cidade: safeCell(brand.city),
    'Área de Atuação': safeCell(brand.categoryName),
    Atendimento: formatServiceModeLabel(brand.serviceMode),
    'Produtos / Serviços': safeCell(brand.servicesSummary || brand.bio),
    Instagram: safeCell(brand.instagram),
    Site: safeCell(brand.website),
  }));

  if (rows.length === 0) return 0;

  downloadWorkbook(
    rows,
    'Contatos Clube',
    `contatos-clube-damas-em-movimento-${getTodaySlug()}.xlsx`
  );
  return rows.length;
}
