import type { Metadata } from 'next';
import { CreateCta } from '@/components/site/home/create-cta';
import { HomeHero } from '@/components/site/home/hero';
import { OccasionShowcase, type ShowcaseWorld } from '@/components/site/home/occasion-showcase';
import { CapabilitiesMenu, FaqNotes, Itinerary, OccasionBand, PersonalLinks, PricingMenu } from '@/components/site/home/sections';
import { SiteShell } from '@/components/site/site-shell';
import { catalogHref } from '@/lib/catalog/discovery';
import { WORLDS, worldTemplates } from '@/lib/catalog/worlds';
import { getLocale } from '@/lib/locale-server';

export const metadata: Metadata = {
  title: { absolute: 'Invitesion — Digital invitations, RSVP and guest lists for every event' },
  description:
    'Design an invitation, send every guest a personal link and watch the RSVPs land in one list. Weddings, birthdays, family, business and community events. Free to draft, pay once to share.',
};

const SAMPLES: Record<string, { description: string; sample: ShowcaseWorld['sample'] }> = {
  weddings: {
    description: 'Akad and resepsi on one page, a reply card for every guest, gift details only on their personal link.',
    sample: { eyebrow: 'The wedding of', names: 'Sari & Raka', date: 'Sat 12 June 2027' },
  },
  birthdays: {
    description: 'Bright party pages with the time, the address and a headcount for the cake, from first candles to seventeen.',
    sample: { eyebrow: 'You’re invited', names: 'Raka turns 7', date: 'Sun 14 March, 3 pm' },
  },
  'family-private': {
    description: 'Baby showers, gender reveals and graduations, in calm designs Eyang can read, in Indonesian or English.',
    sample: { eyebrow: 'Come meet', names: 'Baby Alya', date: 'Sun 6 June, noon' },
  },
  'business-organizations': {
    description: 'Launches, conferences and client evenings with a programme, your own registration questions and a CSV of who’s coming.',
    sample: { eyebrow: 'Launch night', names: 'Kopi Senja', date: 'Thu 22 April, 7 pm' },
  },
  'community-entertainment': {
    description: 'Festivals, reunions, galas and shows: one public page to pass around, and a personal link for the people you invite.',
    sample: { eyebrow: 'Neighbourhood festival', names: 'Kampung Fest', date: 'Sun 25 July, 9 am' },
  },
  rsvp: {
    description: 'Designs that lead with the reply card, for the events where the only real question is who’s coming.',
    sample: { eyebrow: 'Class of 2012', names: 'Ten years on', date: 'Sat 27 Nov, 5 pm' },
  },
};

export default async function HomePage() {
  const locale = await getLocale();
  const worlds: ShowcaseWorld[] = WORLDS.map((entry) => ({
    id: entry.id,
    path: entry.path,
    label: entry.label,
    tint: entry.tint,
    cover: entry.cover,
    coverAlt: entry.coverAlt,
    count: worldTemplates(entry.id).length,
    catalogHref: entry.id === 'rsvp' ? entry.path : catalogHref({ group: entry.id }),
    ...SAMPLES[entry.id],
  }));

  return (
    <SiteShell>
      <HomeHero />
      <OccasionBand />
      <PersonalLinks />
      <div className="py-[clamp(56px,6.4vw,96px)]">
        <OccasionShowcase worlds={worlds} />
      </div>
      <div className="py-[clamp(56px,6.4vw,96px)]">
        <CapabilitiesMenu />
      </div>
      <Itinerary locale={locale} />
      <PricingMenu locale={locale} />
      <FaqNotes />
      <div className="pb-[clamp(40px,5vw,72px)] pt-[clamp(56px,6.4vw,96px)]">
        <CreateCta />
      </div>
    </SiteShell>
  );
}
