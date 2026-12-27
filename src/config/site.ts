/**
 * Datos de contacto y cumplimiento legal del sitio en un solo lugar.
 * Cambia PUBLIC_WHATSAPP_NUMBER, PUBLIC_RNT_NUMBER, PUBLIC_NIT o PUBLIC_LEGAL_NAME en .env.
 */
const raw = (import.meta.env.PUBLIC_WHATSAPP_NUMBER as string | undefined) ?? '573001234567';
const digits = raw.replace(/\D/g, '');

function format(d: string) {
  // Colombia: +57 300 123 4567
  if (d.startsWith('57') && d.length === 12) return `+57 ${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8)}`;
  return `+${d}`;
}

export const SITE = {
  brandName: 'Villa MCJ',
  legalName: (import.meta.env.PUBLIC_LEGAL_NAME as string | undefined)?.trim() || 'Villa MCJ',
  nit: (import.meta.env.PUBLIC_NIT as string | undefined)?.trim() || '',
  rnt: (import.meta.env.PUBLIC_RNT_NUMBER as string | undefined)?.trim() || '',
  email: 'reservas@villamcj.com',
  whatsapp: digits,
  phoneDisplay: format(digits),
  phoneHref: `tel:+${digits}`,
  location: 'Guamal, Meta, Colombia',
} as const;
