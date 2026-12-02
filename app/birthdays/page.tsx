import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import { BirthdaysHero } from '@/components/worlds/birthdays/hero';
import { PartyMaker } from '@/components/worlds/birthdays/party-maker';
import { BirthdayDetails } from '@/components/worlds/birthdays/stories';
import { birthdaysType } from '@/components/worlds/birthdays/type';
import { WorldCta } from '@/components/worlds/shared/story';
import { WorldAmbient } from '@/components/worlds/shared/world-ambient';
import { WorldCatalog } from '@/components/worlds/shared/world-catalog';
import { WorldFrame } from '@/components/worlds/shared/world-frame';
import { initialFilters, toCatalogItems } from '@/lib/catalog/catalog-items';
import { worldTemplates } from '@/lib/catalog/worlds';
import { getLocale } from '@/lib/locale-server';

export const metadata: Metadata = {
  title: 'Birthday party invitations',
  description: 'Bright birthday invitations with the time, the address and an RSVP headcount, from first birthdays to sweet seventeen.',
  alternates: { canonical: '/birthdays' },
};

type Query = { searchParams: Promise<{ category?: string; style?: string }> };

export default async function BirthdaysPage({ searchParams }: Query) {
  const [locale, query] = await Promise.all([getLocale(), searchParams]);
  const items = toCatalogItems(worldTemplates('birthdays'), locale);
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
