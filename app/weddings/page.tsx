import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import { statusWord, Story, WorldCta } from '@/components/worlds/shared/story';
import st from '@/components/worlds/shared/stories.module.css';
import { WorldCatalog } from '@/components/worlds/shared/world-catalog';
import { WorldFrame } from '@/components/worlds/shared/world-frame';
import { WeddingGifts } from '@/components/worlds/weddings/gifts';
import { WeddingsHero } from '@/components/worlds/weddings/hero';
import { WeddingReplyCard } from '@/components/worlds/weddings/reply';
import { WeddingCouple } from '@/components/worlds/weddings/couple';
import { Spread } from '@/components/worlds/shared/spread';
import { WeddingDay, WeddingWishes } from '@/components/worlds/weddings/stories';
import { initialFilters, toCatalogItems } from '@/lib/catalog/catalog-items';
import { worldTemplates } from '@/lib/catalog/worlds';
import { getLocale } from '@/lib/locale-server';
import { getVisitorCurrency } from '@/lib/pricing-server';

export const metadata: Metadata = {
  title: 'Wedding invitations with RSVP',
  description: 'Digital wedding invitations for akad and resepsi, with a personal link and a reply card for every guest. Free to draft.',
  alternates: { canonical: '/weddings' },
};

type Query = { searchParams: Promise<{ category?: string; style?: string }> };

export default async function WeddingsPage({ searchParams }: Query) {
  const [locale, query] = await Promise.all([getLocale(), searchParams]);
  const items = toCatalogItems(worldTemplates('weddings'), locale, await getVisitorCurrency());
  return (
    <SiteShell world="weddings">
      <WorldFrame world="weddings">
        <WeddingsHero count={items.length} />
        <WorldCatalog
          title="Pick your suite"
          lead="Weddings, anniversaries and bridal showers. Tap a card for a closer look."
          items={items}
          layout="suite"
          {...initialFilters(items, query)}
        />
        <Spread
          id="couple-title"
          title="Two names, two families"
          lead="Mempelai first, the way every invitation here opens: each of you in an arch, with your parents’ names beneath. Then the photos, one swipe at a time."
          foot={
            <>
              Profiles with parents’ names: {statusWord(['coupleProfiles'])}. A swipeable gallery: {statusWord(['gallery'])}. These photos were
              generated for this sample and the names are made up.
            </>
          }
        >
          <WeddingCouple />
        </Spread>
        <WeddingDay />
        <Story
          id="reply-title"
          title="The reply card your guests open"
          lead="Their name under “Kepada Yth.”, a countdown to the akad, hadir or not, how many seats, and a few words of doa. Try it: the card answers back."
          note="a sample card, nothing is sent"
        >
          <WeddingReplyCard />
          <p className={`${st.fine} mt-6`}>
            Replies with a guest limit and a deadline: {statusWord(['rsvp', 'rsvpDeadline'])}. “Masih ragu”: {statusWord(['rsvpMaybe'])}. The
            countdown: {statusWord(['countdownCalendar'])}. Ucapan on the page: {statusWord(['wishes'])}.
          </p>
        </Story>
        <WeddingGifts />
        <WeddingWishes />
        <WorldCta
          title="Your date is set. The reply cards are ready."
          lead="Draft it tonight and share it when it feels right. You only pay once guests can see it."
          event="wedding"
          action="Start your wedding invite"
        />
      </WorldFrame>
    </SiteShell>
  );
}
