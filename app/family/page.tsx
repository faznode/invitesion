import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import s from '@/components/site/site.module.css';
import { FamilyHero } from '@/components/worlds/family/hero';
import { FamilyLanguages } from '@/components/worlds/family/languages';
import { FamilyReading } from '@/components/worlds/family/reading';
import { FamilyCircles } from '@/components/worlds/family/stories';
import { familyType } from '@/components/worlds/family/type';
import { WorldCta } from '@/components/worlds/shared/story';
import { WorldCatalog } from '@/components/worlds/shared/world-catalog';
import { WorldFrame } from '@/components/worlds/shared/world-frame';
import { initialFilters, toCatalogItems } from '@/lib/catalog/catalog-items';
import { worldTemplates } from '@/lib/catalog/worlds';
import { getLocale } from '@/lib/locale-server';
import { claimStatus, STATUS_LABEL } from '@/lib/marketing/capabilities';

export const metadata: Metadata = {
  title: 'Family event invitations',
  description: 'Invitations for baby showers, gender reveals, graduations and anniversaries, in Indonesian or English, easy for every generation to read.',
  alternates: { canonical: '/family' },
};

type Query = { searchParams: Promise<{ category?: string; style?: string }> };

export default async function FamilyPage({ searchParams }: Query) {
  const [locale, query] = await Promise.all([getLocale(), searchParams]);
  const items = toCatalogItems(worldTemplates('family-private'), locale);
  const bilingual = claimStatus(['guestPageBilingual']);
  return (
    <SiteShell>
      <WorldFrame world="family-private" fontClass={familyType.variable}>
        <FamilyHero count={items.length} />
        <WorldCatalog
          title="The family album"
          lead="Grouped by occasion, so the baby shower designs sit together."
          items={items}
          layout="album"
          {...initialFilters(items, query)}
        />
        <FamilyReading />
        <FamilyLanguages statusLabel={bilingual === 'available' ? null : STATUS_LABEL[bilingual].en} />
        <FamilyCircles />
        <WorldCta
          title="Gather everyone, from Eyang to the newest cousin."
          lead="Start the draft now and share it once the date is settled."
          tint={s.fieldMint}
          sticker="/site/stickers/house.webp"
          event="family"
          action="Start a family invite"
        />
      </WorldFrame>
    </SiteShell>
  );
}
