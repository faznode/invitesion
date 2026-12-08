export type Locale = 'id' | 'en';

const ENGLISH_COUNTRIES = new Set([
  'AU', 'CA', 'GB', 'IE', 'IN', 'MY', 'NZ', 'PH', 'SG', 'US', 'ZA',
]);

/**
 * Geo country is supplied by the trusted reverse-proxy/CDN header. It is a
 * stronger signal than browser UI language for an automatic first choice.
 */
export function localeFromCountry(country?: string | null): Locale | null {
  if (!country || country.length !== 2) return null;
  return ENGLISH_COUNTRIES.has(country.toUpperCase()) ? 'en' : 'id';
}

/** Reads the first weighted browser language tag, not a substring match. */
export function localeFromAcceptLanguage(value?: string | null): Locale | null {
  if (!value) return null;
  const firstLanguage = value.split(',')[0]?.trim().toLowerCase();
  if (!firstLanguage) return null;
  return firstLanguage === 'en' || firstLanguage.startsWith('en-') ? 'en' : 'id';
}

/**
 * The source language (ADR-O25, the owner's rule of 2026-12-08). Every text is written in English, and the owner's
 * translation system produces the other languages from it.
 */
export const SOURCE_LOCALE: Locale = 'en';

/**
 * Auto policy: the source language for every visitor, until the translation system ships. A visitor's own choice in the
 * language switcher still wins (proxy.ts). The two readers above are kept for that system, which will choose by place
 * and browser again.
 */
export function resolveLocale(): Locale {
  return SOURCE_LOCALE;
}

export function invitationStatusLabel(status: string, locale: Locale) {
  const labels = locale === 'en'
    ? { DRAFT: 'Draft', PUBLISHED: 'Published', EXPIRED: 'Expired' }
    : { DRAFT: 'Draf', PUBLISHED: 'Tayang', EXPIRED: 'Berakhir' };
  return labels[status as keyof typeof labels] ?? status;
}

export function rsvpStatusLabel(status: string, locale: Locale) {
  const labels = locale === 'en'
    ? { PENDING: 'Pending', CONFIRMED: 'Confirmed', DECLINED: 'Declined', MAYBE: 'Maybe' }
    : { PENDING: 'Menunggu', CONFIRMED: 'Hadir', DECLINED: 'Tidak hadir', MAYBE: 'Mungkin' };
  return labels[status as keyof typeof labels] ?? status;
}

export const messages = {
  id: {
    overview: 'Ringkasan', invitations: 'Undangan saya', guests: 'Tamu & RSVP',
    templates: 'Pilih tema', account: 'Akun', logout: 'Keluar',
  },
  en: {
    overview: 'Overview', invitations: 'My invitations', guests: 'Guests & RSVP',
    templates: 'Choose a theme', account: 'Account', logout: 'Sign out',
  },
} as const;
