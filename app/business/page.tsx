import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import s from '@/components/site/site.module.css';
import { BusinessHero } from '@/components/worlds/business/hero';
import { BusinessAgenda, BusinessRegistrations, BusinessTeam } from '@/components/worlds/business/stories';
import { WorldCta } from '@/components/worlds/shared/story';
import { WorldCatalog } from '@/components/worlds/shared/world-catalog';
import { WorldFrame } from '@/components/worlds/shared/world-frame';
import { initialFilters, toCatalogItems } from '@/lib/catalog/catalog-items';
import { worldTemplates } from '@/lib/catalog/worlds';
import { getLocale } from '@/lib/locale-server';
import { claimStatus, STATUS_LABEL } from '@/lib/marketing/capabilities';

export const metadata: Metadata = {
  title: 'Business and corporate event invitations',
  description: 'Invitations for launches, conferences, kickoffs, workshops and client evenings, with a programme, registration questions and a CSV of who’s coming.',
  alternates: { canonical: '/business' },
};

type Query = { searchParams: Promise<{ category?: string; style?: string }> };

export default async function BusinessPage({ searchParams }: Query) {
  const [locale, query] = await Promise.all([getLocale(), searchParams]);
  const items = toCatalogItems(worldTemplates('business-organizations'), locale);
  const checkIn = claimStatus(['guestPass', 'checkInScanner']);
  return (
    <SiteShell>
      <WorldFrame world="business-organizations">
        <BusinessHero count={items.length} checkInLabel={checkIn === 'available' ? null : STATUS_LABEL[checkIn].en} />
        <WorldCatalog
          title="Compare the designs"
          lead="Every business design side by side: the occasion it suits, its style and what publishing costs."
          items={items}
          layout="ledger"
          {...initialFilters(items, query)}
        />
        <BusinessAgenda />
        <BusinessRegistrations />
        <BusinessTeam />
        <WorldCta
          title="Put the date in their calendars."
          lead="Set up the page, send the links and watch the list fill. One payment per event, no subscription."
          tint={s.fieldSky}
          sticker="/site/stickers/badge.webp"
          event="business"
          action="Set up your event"
        />
      </WorldFrame>
    </SiteShell>
  );
}
