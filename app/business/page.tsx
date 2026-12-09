import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import { BusinessHero } from '@/components/worlds/business/hero';
import { BusinessGuestPass } from '@/components/worlds/business/pass';
import { BusinessSaveDate } from '@/components/worlds/business/save-date';
import { BusinessAgenda, BusinessRegistrations, BusinessTeam } from '@/components/worlds/business/stories';
import { statusWord, Story, WorldCta } from '@/components/worlds/shared/story';
import st from '@/components/worlds/shared/stories.module.css';
import { WorldAmbient } from '@/components/worlds/shared/world-ambient';
import { WorldCatalog } from '@/components/worlds/shared/world-catalog';
import { WorldFrame } from '@/components/worlds/shared/world-frame';
import { initialFilters, toCatalogItems } from '@/lib/catalog/catalog-items';
import { worldTemplates } from '@/lib/catalog/worlds';
import { getLocale } from '@/lib/locale-server';
import { getVisitorCurrency } from '@/lib/pricing-server';
import { claimStatus, STATUS_LABEL } from '@/lib/marketing/capabilities';

export const metadata: Metadata = {
  title: 'Business and corporate event invitations',
  description: 'Invitations for launches, conferences, kickoffs, workshops and client evenings, with a programme, registration questions and a CSV of who’s coming.',
  alternates: { canonical: '/business' },
};

type Query = { searchParams: Promise<{ category?: string; style?: string }> };

export default async function BusinessPage({ searchParams }: Query) {
  const [locale, query] = await Promise.all([getLocale(), searchParams]);
  const items = toCatalogItems(worldTemplates('business-organizations'), locale, await getVisitorCurrency());
  const checkIn = claimStatus(['guestPass', 'checkInScanner']);
  return (
    <SiteShell world="business-organizations">
      <WorldFrame world="business-organizations">
        <BusinessHero
          count={items.length}
          checkInLabel={checkIn === 'available' ? null : STATUS_LABEL[checkIn].en}
          living={<WorldAmbient world="business-organizations" layout="split" />}
        />
        <WorldCatalog
          title="Compare the designs"
          lead="Every business design side by side: the occasion it suits, its style and what publishing costs."
          items={items}
          layout="ledger"
          {...initialFilters(items, query)}
        />
        <BusinessAgenda />
        <Story
          id="save-title"
          title="In their calendar before they close the tab"
          lead="One tap to Google Calendar, a real file for Apple and Outlook, and the answers guests look for the night before."
          note="the .ics file is real"
        >
          <div className="flex flex-col gap-6">
            <BusinessSaveDate />
            <p className={st.fine}>
              Add to calendar, with an .ics file: {statusWord(['countdownCalendar'])}. Open in Maps: {statusWord(['mapLink'])}.
            </p>
          </div>
        </Story>
        <BusinessRegistrations />
        <Story
          id="pass-title"
          title="A pass in every pocket, a fast line at the door"
          lead="Each registered guest gets a pass with a code. Your door team scans it and the room count moves on its own."
          note="a sample pass, the code is not scannable"
          flip
        >
          <BusinessGuestPass />
          <p className={`${st.fine} mt-6`}>
            Guest passes and the door scanner: {statusWord(['guestPass', 'checkInScanner'])}.
          </p>
        </Story>
        <BusinessTeam />
        <WorldCta
          title="Put the date in their calendars."
          lead="Set up the page, send the links and watch the list fill. One payment per event, no subscription."
          event="business"
          action="Set up your event"
        />
      </WorldFrame>
    </SiteShell>
  );
}
