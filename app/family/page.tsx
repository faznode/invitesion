import type { Metadata } from 'next';
import { SiteShell } from '@/components/site/site-shell';
import { FamilyHero } from '@/components/worlds/family/hero';
import { FamilyLanguages } from '@/components/worlds/family/languages';
import { FamilyReading } from '@/components/worlds/family/reading';
import { FamilyGreetingCard } from '@/components/worlds/family/greeting';
import { FamilyCircles } from '@/components/worlds/family/stories';
import { familyType } from '@/components/worlds/family/type';
import { statusWord, Story, WorldCta } from '@/components/worlds/shared/story';
import st from '@/components/worlds/shared/stories.module.css';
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
    <SiteShell world="family-private">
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
        <Story
          id="greeting-title"
          title="A card that opens like the real one"
          lead="Eyang taps once, the card unfolds, and one tap on a ready-made answer is her whole reply. No form to fill in."
          note="a sample card, nothing is sent"
        >
          <FamilyGreetingCard />
          <p className={`${st.fine} mt-6`}>
            One-tap replies on the card: {statusWord(['rsvp'])}. Sending each link from your own WhatsApp: {statusWord(['whatsappLinks'])}.
            Replies and thank-yous as WhatsApp messages: {statusWord(['whatsappAutomation'])}.
          </p>
        </Story>
        <WorldCta
          title="Gather everyone, from Eyang to the newest cousin."
          lead="Start the draft now and share it once the date is settled."
          event="family"
          action="Start a family invite"
        />
      </WorldFrame>
    </SiteShell>
  );
}
