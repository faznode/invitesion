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
import { HOME_CURRENCY, tierPriceLabel } from '@/lib/pricing';
import { getVisitorCurrency } from '@/lib/pricing-server';

export const metadata: Metadata = {
  title: 'Pricing: pay once per invitation',
  description: `Drafts and previews are free. Publish with Standard (${tierPriceLabel('standard', HOME_CURRENCY, 'en')}) or Premium (${tierPriceLabel('premium', HOME_CURRENCY, 'en')}): one payment, live for 12 months, no subscription.`,
  alternates: { canonical: '/pricing' },
};

export default async function PricingPage() {
  const locale = await getLocale();
  const currency = await getVisitorCurrency();
  return (
    <SiteShell>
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
