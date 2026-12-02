import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import s from '@/components/site/site.module.css';
import { CommunityHero } from '@/components/worlds/community/hero';
import { CommunityLineup } from '@/components/worlds/community/lineup';
import { CommunityLinks, CommunityShare } from '@/components/worlds/community/stories';
import { communityType } from '@/components/worlds/community/type';
import { WorldCta } from '@/components/worlds/shared/story';
import { WorldCatalog } from '@/components/worlds/shared/world-catalog';
import { WorldFrame } from '@/components/worlds/shared/world-frame';
import { initialFilters, toCatalogItems } from '@/lib/catalog/catalog-items';
import { worldTemplates } from '@/lib/catalog/worlds';
import { getLocale } from '@/lib/locale-server';

export const metadata: Metadata = {
  title: 'Community, reunion and show invitations',
  description: 'Invitations for festivals, reunions, galas and shows: one public page for the group chat, personal links for the guests you count.',
  alternates: { canonical: '/community' },
};

type Query = { searchParams: Promise<{ category?: string; style?: string }> };

export default async function CommunityPage({ searchParams }: Query) {
  const [locale, query] = await Promise.all([getLocale(), searchParams]);
  const items = toCatalogItems(worldTemplates('community-entertainment'), locale);
  return (
    <SiteShell>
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
        <CommunityLinks />
        <CommunityShare />
        <WorldCta
          title="Get the whole neighbourhood there."
          lead="One page for the group chat, and personal links for the people you’re counting on."
          tint={s.fieldButter}
          sticker="/site/stickers/megaphone.webp"
          event="community"
          action="Make the festival page"
        />
      </WorldFrame>
    </SiteShell>
  );
}
