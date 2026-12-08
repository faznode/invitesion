import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import { CommunityHero } from '@/components/worlds/community/hero';
import { CommunityLineup } from '@/components/worlds/community/lineup';
import { CommunitySignupSheet } from '@/components/worlds/community/signup';
import { CommunityVenueMap } from '@/components/worlds/community/venue-map';
import { CommunityLivestream } from '@/components/worlds/community/livestream';
import { CommunityLinks, CommunityShare } from '@/components/worlds/community/stories';
import { communityType } from '@/components/worlds/community/type';
import { statusWord, Story, WorldCta } from '@/components/worlds/shared/story';
import st from '@/components/worlds/shared/stories.module.css';
import { WorldCatalog } from '@/components/worlds/shared/world-catalog';
import { WorldFrame } from '@/components/worlds/shared/world-frame';
import { initialFilters, toCatalogItems } from '@/lib/catalog/catalog-items';
import { worldTemplates } from '@/lib/catalog/worlds';
import { getLocale } from '@/lib/locale-server';
import { getVisitorCurrency } from '@/lib/pricing-server';

export const metadata: Metadata = {
  title: 'Community, reunion and show invitations',
  description: 'Invitations for festivals, reunions, galas and shows: one public page for the group chat, personal links for the guests you count.',
  alternates: { canonical: '/community' },
};

type Query = { searchParams: Promise<{ category?: string; style?: string }> };

export default async function CommunityPage({ searchParams }: Query) {
  const [locale, query] = await Promise.all([getLocale(), searchParams]);
  const items = toCatalogItems(worldTemplates('community-entertainment'), locale, await getVisitorCurrency());
  return (
    <SiteShell world="community-entertainment">
      <WorldFrame world="community-entertainment" fontClass={communityType.variable}>
        <CommunityHero count={items.length} />
        <WorldCatalog
          title="On the poster wall"
          lead="Festivals, reunions, galas and shows. Swipe along, tap one for a closer look."
          items={items}
          layout="posters"
          {...initialFilters(items, query)}
        />
        <CommunityLineup />
        <Story
          id="venue-title"
          title="Find the stage, the food and the quiet room"
          lead="A festival field is easy to get lost on. Pin the plan to the invitation, and one button opens the way there."
          note="tap a place"
        >
          <div className="flex flex-col gap-6">
            <CommunityVenueMap />
            <p className={st.fine}>
              The Open in Maps button: {statusWord(['mapLink'])}. Your own site plan, added as a picture: {statusWord(['gallery'])}.
            </p>
          </div>
        </Story>
        <Story
          id="signup-title"
          title="The sign-up sheet, minus the clipboard"
          lead="Tumpeng, chairs, the sound system, the clean-up crew: list what the fest needs and let neighbours claim a slot straight from the group chat."
          note="a sample sheet, nothing is sent"
          flip
        >
          <CommunitySignupSheet />
          <p className={`${st.fine} mt-6`}>
            A question of your own, like what each neighbour brings, with the answers counted: {statusWord(['rsvpQuestions', 'answerSummary'])}. Slots
            that close once they fill up: {statusWord(['registrationCapacity'])}.
          </p>
        </Story>
        <Story
          id="stream-title"
          title="For the neighbours who can’t come"
          lead="Grandparents, the night shift, the cousin overseas. Put the stream on the invitation and mark which parts will be on screen."
          note="the button waits for showtime"
        >
          <div className="flex flex-col gap-6">
            <CommunityLivestream />
            <p className={st.fine}>
              A livestream button that opens your YouTube or Instagram Live link: {statusWord(['livestreamLink'])}.
            </p>
          </div>
        </Story>
        <CommunityLinks />
        <CommunityShare />
        <WorldCta
          title="Get the whole neighbourhood there."
          lead="One page for the group chat, and personal links for the people you’re counting on."
          event="community"
          action="Make the festival page"
        />
      </WorldFrame>
    </SiteShell>
  );
}
