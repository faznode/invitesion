import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { getMarketingCopy } from '@/app/marketing-copy';
import type { Locale } from '@/lib/i18n';
import { startDraftHref } from '@/lib/invitation/start-draft-href';
import { howYouPay } from '@/lib/marketing/payment-claim';
import { tierPriceLabel } from '@/lib/pricing';
import type { Currency } from '@/lib/payment/money';
import { SectionHead } from '../marks';
import p from '../page.module.css';
import s from '../site.module.css';

/**
 * The price, set large because it is the offer. Amounts come from `lib/pricing.ts` through `tierPriceLabel`, so they
 * always equal what checkout charges (B-002).
 */
export function PriceTag({ locale, currency }: { locale: Locale; currency: Currency }) {
  return (
    <div className={p.priceTag}>
      <span className={p.priceTagHole} aria-hidden="true" />
      <p className={p.priceTagFrom}>Publish from</p>
      <p className={p.priceTagAmount}>{tierPriceLabel('standard', currency, locale)}</p>
      <p className={p.priceTagNote}>once per invitation, live for 12 months</p>
      <p className={p.priceTagFoot}>
        <span>Drafts</span>
        <span>Free</span>
      </p>
    </div>
  );
}

/**
 * Draft, Standard and Premium side by side. The item lists are the claims-checked marketing copy (B-022 cross-checks
 * every line against a shipped capability), so this page can never promise more than the product does.
 */
export function PlanSheets({ locale, currency }: { locale: Locale; currency: Currency }) {
  const copy = getMarketingCopy(locale, currency);
  const plans = [
    { name: 'Draft and preview', price: 'Free', per: 'while you prepare', desc: copy.pricingPlanBody, items: copy.pricingIncluded, className: s.fieldMist },
    { name: 'Standard', price: copy.tierStandardPrice, per: 'per invitation, live 12 months', desc: copy.tierStandardDesc, items: copy.tierStandardItems, className: s.fieldButter },
    { name: 'Premium', price: copy.tierPremiumPrice, per: 'per invitation, live 12 months', desc: copy.tierPremiumDesc, items: copy.tierPremiumItems, className: p.planInk },
  ];
  return (
    <section className={s.section} aria-labelledby="plans-title">
      <div className={s.wrap}>
        <SectionHead id="plans-title" title="What each plan covers" lead="Everyone starts on a free draft. You pick Standard or Premium when you publish." />
        <div className={`${p.plans} mt-12`}>
          {plans.map((plan, index) => (
            <article key={plan.name} className={`${p.plan} ${plan.className} ${s.reveal}`} data-reveal="" style={{ '--i': index } as React.CSSProperties} aria-labelledby={`plan-${index}`}>
              <h3 id={`plan-${index}`} className={p.planName}>
                {plan.name}
              </h3>
              <p className={p.planPrice}>
                <strong>{plan.price}</strong>
                {plan.per ? <span>{plan.per}</span> : null}
              </p>
              <p className={p.planDesc}>{plan.desc}</p>
              <ul className={p.planList}>
                {plan.items.map((item) => (
                  <li key={item}>
                    <Check aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <div className={p.plansFoot}>
          <Link href={startDraftHref()} className={s.btn}>
            Start a free draft <ArrowRight aria-hidden="true" />
          </Link>
          <p>One payment per invitation, never a subscription. {howYouPay()}</p>
        </div>
      </div>
    </section>
  );
}
