import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import s from '@/components/site/site.module.css';
import { WorldCta } from '@/components/worlds/shared/story';
import { WorldCatalog } from '@/components/worlds/shared/world-catalog';
import { WorldFrame } from '@/components/worlds/shared/world-frame';
import { WeddingGifts } from '@/components/worlds/weddings/gifts';
import { WeddingsHero } from '@/components/worlds/weddings/hero';
import { WeddingDay, WeddingWishes } from '@/components/worlds/weddings/stories';
import { initialFilters, toCatalogItems } from '@/lib/catalog/catalog-items';
import { worldTemplates } from '@/lib/catalog/worlds';
import { getLocale } from '@/lib/locale-server';

export const metadata: Metadata = {
  title: 'Wedding invitations with RSVP',
  description: 'Digital wedding invitations for akad and resepsi, with a personal link and a reply card for every guest. Free to draft.',
  alternates: { canonical: '/weddings' },
};

type Query = { searchParams: Promise<{ category?: string; style?: string }> };

export default async function WeddingsPage({ searchParams }: Query) {
  const [locale, query] = await Promise.all([getLocale(), searchParams]);
  const items = toCatalogItems(worldTemplates('weddings'), locale);
  return (
    <SiteShell>
      <WorldFrame world="weddings">
        <WeddingsHero count={items.length} />
        <WorldCatalog
          title="Pick your suite"
          lead="Weddings, anniversaries and bridal showers. Tap a card for a closer look."
          items={items}
          layout="suite"
          {...initialFilters(items, query)}
        />
        <WeddingDay />
        <WeddingGifts />
        <WeddingWishes />
        <WorldCta
          title="Your date is set. The reply cards are ready."
          lead="Draft it tonight and share it when it feels right. You only pay once guests can see it."
          tint={s.fieldBlush}
          sticker="/site/stickers/rings.webp"
          event="wedding"
          action="Start your wedding invite"
        />
      </WorldFrame>
    </SiteShell>
  );
}
