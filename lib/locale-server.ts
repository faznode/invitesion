import { cookies, headers } from 'next/headers';
import { SOURCE_LOCALE, type Locale } from './i18n';

/** The locale proxy.ts resolved: the visitor's own choice, else the source language (ADR-O25). */
export async function getLocale(): Promise<Locale> {
  const locale = (await headers()).get('x-app-locale');
  if (locale === 'en' || locale === 'id') return locale;

  // Safe fallback for direct server rendering outside middleware.
  const cookieLocale = (await cookies()).get('locale')?.value;
  return cookieLocale === 'id' ? 'id' : SOURCE_LOCALE;
}

export function t(locale: Locale, id: string, en: string) {
  return locale === 'en' ? en : id;
}
