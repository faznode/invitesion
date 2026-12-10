import type { WorldTint } from '@/lib/catalog/worlds';

export type Testimonial = {
  id: string;
  quote: string;
  name: string;
  initials: string;
  occasion: string;
  city: string;
  guests: number;
  cover: string;
  tint: WorldTint;
};

/**
 * Placeholder stories for layout review only. Replace them with real host quotes (with the host's permission) and flip
 * this to false before launch; while it is true the section says plainly that these are samples.
 *
 * AR-73: a sample still tells a visitor what the product does, so each one describes only what is on by default. Sharing
 * the guest list with someone else is team access, a limited trial (`FLAG_TEAM_ACCESS`), and no sample describes it.
 */
export const TESTIMONIALS_ARE_PLACEHOLDERS = true;

export const TESTIMONIALS: readonly Testimonial[] = [
  {
    id: 'sari-raka',
    quote: 'Mama kept asking who’d replied. I showed her the guest list on my phone and the phone calls stopped.',
    name: 'Sari & Raka',
    initials: 'SR',
    occasion: 'Wedding',
    city: 'Bandung',
    guests: 320,
    cover: '/site/covers/wedding.webp',
    tint: 'blush',
  },
  {
    id: 'nadia',
    quote: 'Eyang read the whole thing on her own phone. Big letters, no app. That was the whole point.',
    name: 'Nadia W.',
    initials: 'NW',
    occasion: 'Baby shower',
    city: 'Tangerang',
    guests: 45,
    cover: '/site/covers/family.webp',
    tint: 'mint',
  },
  {
    id: 'bima',
    quote: 'Forty kids, forty parents, one link. Even the plus-ones sorted themselves out.',
    name: 'Bima P.',
    initials: 'BP',
    occasion: 'Birthday',
    city: 'Surabaya',
    guests: 80,
    cover: '/site/covers/birthday.webp',
    tint: 'peach',
  },
];
