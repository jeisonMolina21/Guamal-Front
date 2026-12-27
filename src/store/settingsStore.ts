import { atom } from 'nanostores';
import { SITE } from '../config/site';
import {
  buildPhoneHref,
  buildWhatsAppUrl,
  cleanPhoneDigits,
  formatPhoneDisplay,
} from '../utils/formatters';

export interface PublicSiteSettings {
  whatsappDigits: string;
  whatsappDisplay: string;
  whatsappHref: string;
  phoneHref: string;
  whatsappWelcomeMsg: string;
  address: string;
  checkInTime: string;
  checkOutTime: string;
  minDepositPercent: number;
}

const CACHE_KEY = 'vmcj_public_settings_v1';

function buildState(raw: Record<string, string>): PublicSiteSettings {
  const digits = cleanPhoneDigits(raw.whatsapp_number) || SITE.whatsapp;
  const welcome = raw.whatsapp_welcome_msg?.trim() || `Hola, quisiera asesoría para reservar en ${SITE.brandName}.`;
  return {
    whatsappDigits: digits,
    whatsappDisplay: formatPhoneDisplay(digits),
    whatsappHref: buildWhatsAppUrl(digits, welcome),
    phoneHref: buildPhoneHref(digits),
    whatsappWelcomeMsg: welcome,
    address: raw.hostal_address?.trim() || SITE.location,
    checkInTime: raw.check_in_time?.trim() || '15:00',
    checkOutTime: raw.check_out_time?.trim() || '13:00',
    minDepositPercent: Number(raw.min_deposit_percentage) || 50,
  };
}

export const publicSettings = atom<PublicSiteSettings>(buildState({}));

if (typeof window !== 'undefined') {
  try {
    const cached = sessionStorage.getItem(CACHE_KEY);
    if (cached) {
      publicSettings.set(buildState(JSON.parse(cached)));
    }
  } catch {
    // ignore storage errors
  }
}

let inFlight: Promise<PublicSiteSettings> | null = null;

export function applyLiveSettingsToDom(s: PublicSiteSettings = publicSettings.get()): void {
  if (typeof document === 'undefined') return;

  document.querySelectorAll<HTMLAnchorElement>('[data-wa-link]').forEach((el) => {
    const customMsg = el.getAttribute('data-wa-message');
    el.href = buildWhatsAppUrl(s.whatsappDigits, customMsg || s.whatsappWelcomeMsg);
  });
  document.querySelectorAll<HTMLAnchorElement>('[data-phone-link]').forEach((el) => {
    el.href = s.phoneHref;
  });
  document.querySelectorAll<HTMLElement>('[data-phone-text]').forEach((el) => {
    const prefix = el.getAttribute('data-phone-prefix') || '';
    el.textContent = `${prefix}${s.whatsappDisplay}`;
  });
  document.querySelectorAll<HTMLElement>('[data-address-text]').forEach((el) => {
    el.textContent = s.address;
  });
}

export async function loadPublicSettings(apiUrl: string, force = false): Promise<PublicSiteSettings> {
  if (typeof window === 'undefined') return publicSettings.get();
  if (inFlight && !force) return inFlight;

  inFlight = fetch(`${apiUrl}/settings/public`)
    .then(async (res) => {
      if (!res.ok) return publicSettings.get();
      const raw = (await res.json()) as Record<string, string>;
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(raw));
      } catch {
        // ignore storage errors
      }
      const next = buildState(raw);
      publicSettings.set(next);
      applyLiveSettingsToDom(next);
      return next;
    })
    .catch(() => publicSettings.get())
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}
