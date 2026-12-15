import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FaqNotes } from '@/components/site/home/sections';
import { PageHero } from '@/components/site/page-hero';
import { PlanSheets, PriceTag } from '@/components/site/pricing/plan-sheets';
import { SiteShell } from '@/components/site/site-shell';
import s from '@/components/site/site.module.css';
import { startDraftHref } from '@/lib/invitation/start-draft-href';
import { getLocale } from '@/lib/locale-server';
import {
  DEFAULT_SHARE_IMAGE,
  SITE_LOCALE,
  SITE_NAME,
  breadcrumbJsonLd,
  configuredPublicOrigin,
  jsonLdGraph,
  serializeJsonLd,
  softwareApplicationJsonLd,
  webPageJsonLd,
} from '@/lib/marketing/structured-data';
import { HOME_CURRENCY, tierPriceLabel } from '@/lib/pricing';
import { getVisitorCurrency } from '@/lib/pricing-server';

const PRICING_TITLE = 'Pricing: pay once per invitation';
const PRICING_DESCRIPTION = `Drafts and previews are free. Publish with Standard (${tierPriceLabel('standard', HOME_CURRENCY, 'en')}) or Premium (${tierPriceLabel('premium', HOME_CURRENCY, 'en')}): one payment, live for 12 months, no subscription.`;

export const metadata: Metadata = {
  title: PRICING_TITLE,
  description: PRICING_DESCRIPTION,
  alternates: { canonical: '/pricing' },
  openGraph: {
    title: `${PRICING_TITLE} · ${SITE_NAME}`,
    description: PRICING_DESCRIPTION,
    url: '/pricing',
    type: 'website',
    siteName: SITE_NAME,
    locale: SITE_LOCALE,
    images: [DEFAULT_SHARE_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${PRICING_TITLE} · ${SITE_NAME}`,
    description: PRICING_DESCRIPTION,
    images: [DEFAULT_SHARE_IMAGE.url],
  },
};

export default async function PricingPage() {
  const locale = await getLocale();
  const currency = await getVisitorCurrency();
  const origin = configuredPublicOrigin();
  const structuredData = serializeJsonLd(
    jsonLdGraph([
      webPageJsonLd(origin, { name: PRICING_TITLE, description: PRICING_DESCRIPTION, path: '/pricing' }),
      softwareApplicationJsonLd(origin, currency),
      breadcrumbJsonLd(origin, [
        { name: 'Home', path: '/' },
        { name: 'Pricing', path: '/pricing' },
      ]),
    ]),
  );

  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
      <PageHero title="Pay once, share for a year" lead="Drafts are free; you pay only when guests can open it." tint="butter" aside={<PriceTag locale={locale} currency={currency} />}>
        {/* Step E.7 (CW-02, CW-07; AR-42): with the creation wizard open, a draft starts before sign-in, at the occasion. */}
        <Link href={startDraftHref()} className={s.btn}>
          Start a free draft <ArrowRight aria-hidden="true" />
        </Link>
        <Link href="/templates" className={s.btnQuiet}>
          Browse templates
        </Link>
      </PageHero>
      <PlanSheets locale={locale} currency={currency} />
      <FaqNotes />
    </SiteShell>
  );
}
