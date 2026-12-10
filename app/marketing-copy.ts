import type { Locale } from '@/lib/i18n';
import type { CapabilityId } from '@/lib/marketing/capabilities';
import { tierPriceLabel } from '@/lib/pricing';
import type { Currency } from '@/lib/payment/money';

export type HeroSlideTheme = 'wedding' | 'rsvp' | 'whatsapp' | 'party';
export type HeroSlide = { theme: HeroSlideTheme; tag: string; q: string; a: string };

export const marketingCopy = {
  en: {
    heroPill: 'One platform for every special moment',
    heroSlides: [
      { theme: 'wedding', tag: 'WEDDINGS', q: 'A wedding invitation to remember?', a: 'Absolutely.' },
      { theme: 'rsvp', tag: 'RSVP', q: 'Hundreds of guest confirmations?', a: 'Under control.' },
      { theme: 'whatsapp', tag: 'WHATSAPP', q: 'Share it with every guest?', a: 'One tap per guest.' },
      { theme: 'party', tag: 'EVERY EVENT', q: 'Birthdays, graduations, reunions?', a: 'All covered.' },
    ] as readonly HeroSlide[],
    heroStageAria: 'Invitesion product preview',
    heroBody:
      'Build your invitation page, share personal links, and watch attendance in real time. All from one place, without the hassle.',
    heroPrimary: 'Start a free draft',
    heroSecondary: 'See how it works',
    heroNote: 'No credit card · Ready in minutes',
    introEyebrow: 'INVITATION PLATFORM',
    introTitle: 'From the first invitation to the last guest home.',
    introBody:
      'Invitesion is more than an invitation page. It is a workspace that makes your event feel better planned, more personal, and easier to manage.',
    featureLink: 'Explore feature',
    features: [
      {
        title: 'Invitation Page',
        text: 'Choose a premium theme, write your story, add schedule, venue, photo gallery, and a countdown to the big day.',
        href: '/features/online-invitations',
      },
      {
        title: 'RSVP & Guest Forms',
        text: 'Collect confirmations, plus-ones, and custom questions in one clean flow.',
        href: '/features/online-rsvps',
      },
      {
        title: 'Guest Management',
        text: 'Manage your guest list, track RSVP status, and send personal WhatsApp links to each guest.',
        href: '/features/guest-list-management',
      },
      {
        title: 'Premium Themes',
        text: 'An exclusive theme collection for weddings, birthdays, graduations, and community events.',
        href: '/features/event-website-builder',
      },
    ],
    guestEyebrow: 'GUEST EXPERIENCE',
    guestTitle: 'As easy as opening a link. As comfortable as replying.',
    guestBody:
      'Guests never need an account. They open their personal link, fill in their response, and every answer lands straight in your dashboard.',
    guestPoints: [
      'Unique link for every guest',
      'RSVP, plus-ones & a message for the host',
      'Share directly via WhatsApp',
    ],
    guestCta: 'Create your first invitation',
    pricingEyebrow: 'INVITESION PRICING',
    pricingTitle: 'Pay once. Active for 12 months.',
    pricingBody:
      'No monthly subscription. Pick the theme that fits, pay once, and your invitation stays live for a full year.',
    pricingBadge: 'TRY FIRST',
    pricingPlan: 'Draft and preview at no cost',
    pricingDraftPrice: 'Free draft',
    pricingPlanBody: 'Make a draft, pick a theme and see how it looks first. Guests can open it once you publish with Standard or Premium.',
    pricingIncluded: [
      'Personal invitation page',
      'RSVP and guest list',
      'Schedule, venue & gallery',
      'Preview before you pay',
    ],
    pricingCta: 'Start a free draft',
    pricingNote: 'For specialised event needs, talk to the Invitesion team once your event is created.',
    tierStandardLabel: 'STANDARD',
    tierStandardPer: 'per invitation · active 12 months',
    tierStandardDesc: 'One theme you choose, with everything on this list.',
    tierStandardItems: [
      'Live, shareable invitation for 12 months',
      '1 Standard theme of your choice',
      'Background music & opening cover',
      'Photo & video gallery',
      'Guest wishes & gift details (bank/QRIS)',
      'Love story & multiple event sessions',
    ],
    tierPremiumLabel: 'PREMIUM',
    tierPremiumPer: 'per invitation · active 12 months',
    tierPremiumDesc: 'Every theme is open to you, and you can switch whenever you like.',
    tierPremiumItems: [
      'Everything in Standard',
      'Every premium theme',
      'Switch to any premium theme, anytime',
      'Priority support',
    ],
    tierCta: 'Get started',
    tierCtaFree: 'Start with a draft',
    roadmapEyebrow: 'AND STILL GROWING',
    roadmapTitle: 'More complete, without losing its simplicity.',
    roadmapBody: 'Some are in limited trial, others are still planned. The labels say which.',
    roadmapItems: [
      'WhatsApp reminders & bulk sending (official API)',
      'Table, souvenir & gift logs',
      'Guest QR check-in',
      'Reseller workspace & credits',
    ],
    ctaTitle: 'Your special moment deserves to be celebrated beautifully.',
    ctaBody: 'Start with a free draft. Pay once when your invitation is ready to share.',
    ctaButton: 'Start a free draft',
    footerTagline: 'The invitation platform that helps good news arrive well.',
    footProduct: 'Product',
    footHelp: 'Support',
    footAccount: 'Account & Legal',
    linkAllFeatures: 'All features',
    linkAllEvents: 'Event types',
    linkPricing: 'Pricing',
    linkHow: 'How it works',
    linkHelp: 'Help Center',
    linkFaq: 'FAQ',
    linkContact: 'Contact',
    linkPrivacy: 'Privacy & security',
    linkSignIn: 'Sign in',
    linkSignUp: 'Sign up free',
    footMeta: [
      { icon: '🇮🇩', text: 'Made in Indonesia' },
      { icon: '💳', text: 'One-time payment per invitation' },
      { icon: '📅', text: 'Active for 12 full months' },
    ],
    footerRights: '© 2026 Invitesion. Made with ❤️ in Indonesia.',
    phoneWedding: 'THE WEDDING OF',
    phoneConfirm: 'Confirm attendance',
    phoneQuestion: 'Can you make it?',
    phoneYes: 'Yes, I will be there ✓',
    phoneNo: 'Sorry, I cannot',
    phoneSaved: 'RSVP saved',
  },
} as const;

/**
 * B-022: the capabilities behind each list item in `marketingCopy`, index for index.
 * `tests/b022-claims.test.ts` requires every item to be available, except roadmap items, which must not be yet; the
 * homepage labels each roadmap item from its status and drops one that has shipped.
 */
export const marketingClaimNeeds = {
  heroSlides: [['themeCatalog', 'invitationPage'], ['rsvp', 'insights'], ['whatsappLinks', 'personalLinks'], ['themeCatalog', 'eventDetails']],
  features: [['themeCatalog', 'loveStory', 'eventDetails', 'mapLink', 'gallery', 'countdownCalendar'], ['rsvp', 'rsvpQuestions'], ['guestList', 'whatsappLinks', 'personalLinks'], ['themeCatalog']],
  guestPoints: [['personalLinks'], ['rsvp', 'wishes'], ['whatsappLinks']],
  pricingIncluded: [['invitationPage', 'draftPreview'], ['rsvp', 'guestList'], ['eventDetails', 'mapLink', 'gallery'], ['draftPreview']],
  tierStandardItems: [['invitationPage'], ['themeCatalog', 'themeSwitch'], ['music'], ['gallery', 'videoEmbeds'], ['wishes', 'giftAccounts'], ['loveStory', 'eventDetails']],
  tierPremiumItems: [['invitationPage'], ['themeCatalog'], ['themeSwitch'], ['supportEmail']],
  roadmapItems: [['whatsappAutomation'], ['seatingLog', 'giftLog'], ['guestPass', 'checkInScanner'], ['resellerWorkspace', 'workspaceCredits']],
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
