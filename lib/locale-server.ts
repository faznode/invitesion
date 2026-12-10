import { headers } from 'next/headers';
import { SOURCE_LOCALE, type Locale } from './i18n';

/** The locale proxy.ts resolved: the source language for every visitor until the translation system ships (ADR-O25, ADR-O33). */
export async function getLocale(): Promise<Locale> {
  const locale = (await headers()).get('x-app-locale');
  if (locale === 'en' || locale === 'id') return locale;

  // Rendered outside the proxy: the source language. The `locale` cookie only mirrors what the proxy resolved; it is
  // not read as intent, so a cookie a browser kept cannot name another language.
  return SOURCE_LOCALE;
}
