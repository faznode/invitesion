import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import { RsvpFollowUps } from '@/components/worlds/rsvp/follow-ups';
import { RsvpHero } from '@/components/worlds/rsvp/hero';
import { RsvpAnatomy, RsvpExport } from '@/components/worlds/rsvp/stories';
import { statusWord, WorldCta } from '@/components/worlds/shared/story';
import { WorldAmbient } from '@/components/worlds/shared/world-ambient';
import { WorldCatalog } from '@/components/worlds/shared/world-catalog';
import { WorldFrame } from '@/components/worlds/shared/world-frame';
import { initialFilters, toCatalogItems } from '@/lib/catalog/catalog-items';
import { worldTemplates } from '@/lib/catalog/worlds';
import { getLocale } from '@/lib/locale-server';
import { getVisitorCurrency } from '@/lib/pricing-server';

export const metadata: Metadata = {
  title: 'RSVP and guest list',
  description: 'Invitation designs that lead with the reply card, for reunions, mixers, brunches, workshops and kids’ parties.',
  alternates: { canonical: '/rsvp' },
};

type Query = { searchParams: Promise<{ category?: string; style?: string }> };

export default async function RsvpPage({ searchParams }: Query) {
  const [locale, query] = await Promise.all([getLocale(), searchParams]);
  const items = toCatalogItems(worldTemplates('rsvp'), locale, await getVisitorCurrency());
  return (
    <SiteShell world="rsvp">
      <WorldFrame world="rsvp">
        <RsvpHero count={items.length} living={<WorldAmbient world="rsvp" layout="frame" />} />
        <WorldCatalog
          title="Reply-first designs"
          lead="Picked because the answer is the whole point. They come from several occasions."
          items={items}
          layout="replies"
          {...initialFilters(items, query)}
        />
        <RsvpAnatomy />
        <RsvpFollowUps statusLine={`Follow-up lists: ${statusWord(['followUpLists'])}. Nudges go out from your own WhatsApp number.`} />
        <RsvpExport />
        <WorldCta
          title="Ask once. Count everyone."
          lead="Send the links, then let the list do the chasing for you."
          event="rsvp"
          action="Start collecting replies"
        />
      </WorldFrame>
    </SiteShell>
  );
}
