/**
 * Datos de contacto y cumplimiento legal del sitio en un solo lugar.
 * Los valores de WhatsApp y ubicación se sobrescriben automáticamente en vivo
 * desde Configuración (/api/settings/public) mediante settingsStore.ts.
 */
import { DEFAULT_BRAND_NAME, DEFAULT_EMAIL, DEFAULT_LOCATION } from '../utils/constants';
import { buildPhoneHref, buildWhatsAppUrl, cleanPhoneDigits, formatPhoneDisplay } from '../utils/formatters';

const raw = (import.meta.env.PUBLIC_WHATSAPP_NUMBER as string | undefined) ?? '573001234567';
const digits = cleanPhoneDigits(raw);

export const SITE = {
  brandName: DEFAULT_BRAND_NAME,
  legalName: (import.meta.env.PUBLIC_LEGAL_NAME as string | undefined)?.trim() || DEFAULT_BRAND_NAME,
  nit: (import.meta.env.PUBLIC_NIT as string | undefined)?.trim() || '',
  rnt: (import.meta.env.PUBLIC_RNT_NUMBER as string | undefined)?.trim() || '',
  email: DEFAULT_EMAIL,
  whatsapp: digits,
  whatsappUrl: buildWhatsAppUrl(digits),
  phoneDisplay: formatPhoneDisplay(digits),
  phoneHref: buildPhoneHref(digits),
  location: DEFAULT_LOCATION,
} as const;
