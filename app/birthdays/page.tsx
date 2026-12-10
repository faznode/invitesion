import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import { BirthdaysHero } from '@/components/worlds/birthdays/hero';
import { PartyMaker } from '@/components/worlds/birthdays/party-maker';
import { BirthdayGroupCard } from '@/components/worlds/birthdays/group-card';
import { BirthdayMixtape } from '@/components/worlds/birthdays/mixtape';
import { BirthdayPhotoStack } from '@/components/worlds/birthdays/photo-stack';
import { BirthdayReplyTicket } from '@/components/worlds/birthdays/reply';
import { BirthdayDetails } from '@/components/worlds/birthdays/stories';
import { birthdaysType } from '@/components/worlds/birthdays/type';
import { statusWord, Story, WorldCta } from '@/components/worlds/shared/story';
import st from '@/components/worlds/shared/stories.module.css';
import { WorldAmbient } from '@/components/worlds/shared/world-ambient';
import { WorldCatalog } from '@/components/worlds/shared/world-catalog';
import { WorldFrame } from '@/components/worlds/shared/world-frame';
import { initialFilters, toCatalogItems } from '@/lib/catalog/catalog-items';
import { worldTemplates } from '@/lib/catalog/worlds';
import { getLocale } from '@/lib/locale-server';
import { getVisitorCurrency } from '@/lib/pricing-server';

export const metadata: Metadata = {
  title: 'Birthday party invitations',
  description: 'Bright birthday invitations with the time, the address and an RSVP headcount, from first birthdays to sweet seventeen.',
  alternates: { canonical: '/birthdays' },
};

type Query = { searchParams: Promise<{ category?: string; style?: string }> };

export default async function BirthdaysPage({ searchParams }: Query) {
  const [locale, query] = await Promise.all([getLocale(), searchParams]);
  const items = toCatalogItems(worldTemplates('birthdays'), locale, await getVisitorCurrency());
  return (
    <SiteShell world="birthdays">
      <WorldFrame world="birthdays" fontClass={birthdaysType.variable}>
        <BirthdaysHero count={items.length} living={<WorldAmbient world="birthdays" layout="split" variant="no-bunches" />} />
        <PartyMaker />
        <WorldCatalog
          title="Pick the party"
          lead="Playful, bold or a little grown-up. Every one of them takes a headcount."
          items={items}
          layout="party"
          {...initialFilters(items, query)}
        />
        <BirthdayDetails />
        <Story
          id="tape-title"
          title="Press play on the party"
          lead="Birthday invitations open with a song. Guests tap to open, the music starts, and a mute button stays in the corner."
          note="press play, it’s short"
          flip
        >
          <div className="flex flex-col gap-6">
            <BirthdayMixtape />
            <p className={st.fine}>Music that starts when the invitation opens: {statusWord(['music'])}.</p>
          </div>
        </Story>
        <Story
          id="reply-title"
          title="Yes, maybe or can’t come"
          lead="Three big answers, a head count for kids and grown-ups, and a line for allergies. Parents reply in seconds and you see who’s coming."
          note="a sample ticket, nothing is sent"
        >
          <BirthdayReplyTicket />
          <p className={`${st.fine} mt-6`}>
            Yes or no with a head count: {statusWord(['rsvp'])}. “Maybe”: {statusWord(['rsvpMaybe'])}. Your own questions, like allergies:{' '}
            {statusWord(['rsvpQuestions'])}.
          </p>
        </Story>
        <Story
          id="card-title"
          title="One card the whole class can sign"
          lead="Friends, cousins and Tante Mira leave a line on the same birthday card, each in their own slant. Raka keeps it after the cake is gone."
          note="a sample card, nothing is sent"
          flip
        >
          <BirthdayGroupCard />
          <p className={`${st.fine} mt-6`}>
            Messages on the page: {statusWord(['wishes'])}. A printable book of them: {statusWord(['wishesBook'])}.
          </p>
        </Story>
        <Story
          id="photos-title"
          title="The party, the morning after"
          lead="The same link keeps working after the cake is gone. Add the photos, and everyone who came flips through the pile."
          note="tap next"
        >
          <div className="flex flex-col gap-6">
            <BirthdayPhotoStack />
            <p className={st.fine}>
              Photos on the page after the party: {statusWord(['gallery'])}. These pictures were generated for this sample.
            </p>
          </div>
        </Story>
        <WorldCta
          title="Cake ordered? Send the invite."
          lead="Start tonight, share it tomorrow. Free until guests can see it."
          event="birthday"
          action="Make the party invite"
        />
      </WorldFrame>
    </SiteShell>
  );
}
