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
 * The one policy: the source language for every visitor, until the translation system ships (ADR-O33). The site offers
 * no language choice, so the proxy reads none (proxy.ts). The two readers above are kept for that system, which will
 * choose by place and browser again.
 */
export function resolveLocale(): Locale {
  return SOURCE_LOCALE;
}

const INVITATION_STATUS_LABELS = { DRAFT: 'Draft', PUBLISHED: 'Published', EXPIRED: 'Expired' } as const;

/** The word a host reads for an invitation's stored status; one copy, in English (ADR-O25). An unknown status reads as stored. */
export function invitationStatusLabel(status: string) {
  return INVITATION_STATUS_LABELS[status as keyof typeof INVITATION_STATUS_LABELS] ?? status;
}

const RSVP_STATUS_LABELS = { PENDING: 'Pending', CONFIRMED: 'Confirmed', DECLINED: 'Declined', MAYBE: 'Maybe' } as const;

/** The word a host reads for a guest's stored answer; one copy, in English (ADR-O25). An unknown status reads as stored. */
export function rsvpStatusLabel(status: string) {
  return RSVP_STATUS_LABELS[status as keyof typeof RSVP_STATUS_LABELS] ?? status;
}
