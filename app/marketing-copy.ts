import type { Locale } from '@/lib/i18n';
import type { CapabilityId } from '@/lib/marketing/capabilities';
import { tierPriceLabel } from '@/lib/pricing';
import type { Currency } from '@/lib/payment/money';

/**
 * The texts of the pricing page's plan sheets (`components/site/pricing/plan-sheets.tsx`), this file's one reader.
 *
 * Until 2026-12-10 the file also held the homepage as it was before the redesign: the hero slides, the features, the
 * guest points, the roadmap, the call to action, the footer and the phone mock. No page read them (AR-70), and the
 * owner said that version is no longer in use, so they are gone. A text a page needs is written where that page reads
 * it; a list of claims names its capabilities below.
 */
export const marketingCopy = {
  en: {
    pricingPlanBody: 'Make a draft, pick a theme and see how it looks first. Guests can open it once you publish with Standard or Premium.',
    pricingIncluded: [
      'Personal invitation page',
      'RSVP and guest list',
      'Schedule, venue & gallery',
      'Preview before you pay',
    ],
    tierStandardDesc: 'One theme you choose, with everything on this list.',
    tierStandardItems: [
      'Live, shareable invitation for 12 months',
      '1 Standard theme of your choice',
      'Background music & opening cover',
      'Photo & video gallery',
      'Guest wishes & gift details (bank/QRIS)',
      'Love story & multiple event sessions',
    ],
    tierPremiumDesc: 'Every theme is open to you, and you can switch whenever you like.',
    tierPremiumItems: [
      'Everything in Standard',
      'Every premium theme',
      'Switch to any premium theme, anytime',
      'Priority support',
    ],
  },
} as const;

/**
 * B-022: the capabilities behind each list item in `marketingCopy`, index for index.
 * `tests/b022-claims.test.ts` requires every item to be available.
 */
export const marketingClaimNeeds = {
  pricingIncluded: [['invitationPage', 'draftPreview'], ['rsvp', 'guestList'], ['eventDetails', 'mapLink', 'gallery'], ['draftPreview']],
  tierStandardItems: [['invitationPage'], ['themeCatalog', 'themeSwitch'], ['music'], ['gallery', 'videoEmbeds'], ['wishes', 'giftAccounts'], ['loveStory', 'eventDetails']],
  tierPremiumItems: [['invitationPage'], ['themeCatalog'], ['themeSwitch'], ['supportEmail']],
} as const satisfies Record<string, readonly (readonly CapabilityId[])[]>;

/**
 * The copy, priced in the visitor's currency (B.8, ADR-O26). English is the one language written here (ADR-O33), so
 * `locale` formats the prices and chooses no text. Tier prices come from `lib/pricing.ts`, so they always equal what
 * checkout charges (B-002).
 */
export function getMarketingCopy(locale: Locale, currency: Currency) {
  return {
    ...marketingCopy.en,
    tierStandardPrice: tierPriceLabel('standard', currency, locale),
    tierPremiumPrice: tierPriceLabel('premium', currency, locale),
  };
}
