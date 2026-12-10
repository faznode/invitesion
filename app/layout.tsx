import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Instrument_Serif, Manrope, Plus_Jakarta_Sans } from 'next/font/google';
import { SOURCE_LOCALE } from '@/lib/i18n';
import { guestDocumentLanguage } from '@/lib/invitation/guest-document-language';
import { HOME_CURRENCY, tierPriceLabel } from '@/lib/pricing';

/*
 * Two families build the platform: Plus Jakarta Sans (drawn by Tokotype in Jakarta) for every word the platform says,
 * and Cormorant Garamond italic for the handwritten notes and the invitation cards themselves.
 * Manrope stays for the wordmark asset and, with Instrument Serif, for issued invitations whose templates were designed
 * in them; neither is preloaded, so a page only fetches them when it renders them.
 */
// Step A.7 (b) (the owner's yes to Q-O19, 2026-12-10): not preloaded. This layout is every route's, so a preload here
// reaches a guest's invitation page, which never draws the face. A page that draws it fetches it when its text is laid
// out, and shows the fallback until then (`display: 'swap'`).
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap', preload: false });
const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600'],
  style: ['italic'],
  variable: '--font-cormorant',
  display: 'swap',
  preload: false,
});
const manrope = Manrope({ subsets: ['latin'], variable: '--font-sans' });
const instrumentSerif = Instrument_Serif({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-serif',
  style: ['normal', 'italic'],
  preload: false,
});

/** Absolute base for relative metadata URLs (link-preview images, B-010); an invalid value must not break every page. */
function metadataBaseFromEnv(): URL | undefined {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!configured) return undefined;
  try {
    return new URL(configured);
  } catch {
    return undefined;
  }
}

export const metadata: Metadata = {
  metadataBase: metadataBaseFromEnv(),
  title: {
    default: 'Invitesion — Digital invitations, RSVP and guest lists',
    template: '%s · Invitesion',
  },
  description: `Design an invitation, send every guest a personal link and watch the RSVPs arrive in one list. Free to draft; pay once from ${tierPriceLabel('standard', HOME_CURRENCY, 'en')} when you share.`,
  openGraph: {
    title: 'Invitesion — Digital invitations, RSVP and guest lists',
    description: 'One invitation page, one personal link per guest, one RSVP list that keeps itself up to date.',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Invitesion — Digital invitations, RSVP and guest lists',
    description: 'One invitation page, one personal link per guest, one RSVP list that keeps itself up to date.',
  },
};

// maximumScale intentionally omitted — WCAG 1.4.4 requires pinch-zoom to remain enabled.
export const viewport: Viewport = { themeColor: '#ffffff', colorScheme: 'light' };

// B-015: no ClerkProvider here. Guest pages (`/i/*`), marketing pages and `/preview` never use Clerk's client components;
// the route groups that do — (login), (customer), (admin) — wrap themselves in `AuthProvider`.
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // G-018 (I-31): a guest invitation page is in its invitation's language. Every other page is in the source language
  // (ADR-O33): the site offers no language choice, so nothing a request carries can name another one.
  const lang = (await guestDocumentLanguage()) ?? SOURCE_LOCALE;
  return (
    <html
      lang={lang}
      data-scroll-behavior="smooth"
      className={`bg-background text-foreground ${jakarta.variable} ${cormorant.variable} ${manrope.variable} ${instrumentSerif.variable}`}
      style={{ colorScheme: 'light' }}
    >
      <body className="min-h-[100dvh] bg-background text-foreground">{children}</body>
    </html>
  );
}
