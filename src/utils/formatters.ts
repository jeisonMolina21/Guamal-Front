import { BOGOTA_TZ } from './constants';

export function cleanPhoneDigits(raw?: string | null): string {
  return String(raw || '').replace(/\D/g, '');
}

export function formatPhoneDisplay(raw?: string | null): string {
  const d = cleanPhoneDigits(raw);
  if (!d) return '';
  // Colombia mobile: +57 350 549 8014
  if (d.startsWith('57') && d.length === 12) {
    return `+57 ${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8)}`;
  }
  return `+${d}`;
}

export function buildPhoneHref(raw?: string | null): string {
  const d = cleanPhoneDigits(raw);
  return d ? `tel:+${d}` : '#';
}

export function buildWhatsAppUrl(phone?: string | null, message?: string): string {
  let d = cleanPhoneDigits(phone);
  if (!d) return '#';
  // Prepend Colombia country code for 10-digit mobile numbers (3xx...)
  if (d.length === 10 && d.startsWith('3')) d = `57${d}`;
  const base = `https://wa.me/${d}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function formatCOP(amount: number | string | null | undefined): string {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(num) ? num : 0);
}

export function getTodayBogotaIso(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: BOGOTA_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function getBogotaDateAhead(daysAhead = 1): string {
  const [y, m, d] = getTodayBogotaIso().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + daysAhead));
  return dt.toISOString().slice(0, 10);
}

export function formatShortDateEs(iso?: string | null): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'Elegir fecha';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function parseLocalDate(iso?: string | null): Date | null {
  if (!iso) return null;
  const clean = String(iso).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
  const [y, m, d] = clean.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function resolveAssetUrl(url?: string | null, apiBaseUrl?: string): string {
  const clean = String(url || '').trim();
  if (!clean) return '/hero-cabanas.jpg';
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  if (clean.startsWith('/uploads/') && apiBaseUrl) {
    const origin = apiBaseUrl.replace(/\/api\/?$/, '');
    return `${origin}${clean}`;
  }
  return clean;
}
