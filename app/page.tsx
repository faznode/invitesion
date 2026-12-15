import type { Metadata } from 'next';
import { FACE_VAR, occasionFaces } from '@/components/site/faces';
import { CreateCta } from '@/components/site/home/create-cta';
import { HomeHero, type HeroOccasion } from '@/components/site/home/hero';
import { OccasionIndex } from '@/components/site/home/occasion-index';
import { CapabilitiesMenu, FaqNotes, Itinerary, PersonalLinks, PricingMenu } from '@/components/site/home/sections';
import { Testimonials } from '@/components/site/home/testimonials';
import { SiteShell } from '@/components/site/site-shell';
import type { FanCard } from '@/components/three/scenes/occasion-fan';
import { discoverableTemplates } from '@/lib/catalog/discovery';
import { REGISTER_LABEL } from '@/lib/catalog/dna';
import { occasionIndex } from '@/lib/catalog/occasion-index';
import { startDraftHref } from '@/lib/invitation/start-draft-href';
import { quickStartTargets } from '@/lib/invitation/wizard-occasions';
import { getLocale } from '@/lib/locale-server';
import {
  DEFAULT_SHARE_IMAGE,
  SITE_LOCALE,
  SITE_NAME,
  configuredPublicOrigin,
  jsonLdGraph,
  organizationJsonLd,
  serializeJsonLd,
  softwareApplicationJsonLd,
  webSiteJsonLd,
} from '@/lib/marketing/structured-data';
import { getVisitorCurrency } from '@/lib/pricing-server';

const HOME_TITLE = 'Invitesion — Digital invitations, RSVP and guest lists for every event';
const HOME_DESCRIPTION =
  'Design a digital invitation, send every guest a personal link, and track RSVPs in one list. Weddings, birthdays, family, business, and community events.';

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: {
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    url: '/',
    type: 'website',
    siteName: SITE_NAME,
    locale: SITE_LOCALE,
    images: [DEFAULT_SHARE_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [DEFAULT_SHARE_IMAGE.url],
  },
};

export default async function HomePage() {
  const locale = await getLocale();
  const currency = await getVisitorCurrency();
  const entries = occasionIndex();
  // Step E.7 (D-153): one address for every control that starts a draft; the two client components are handed it.
  const startHref = startDraftHref();
  const cards: FanCard[] = entries.map(({ id, cover, dna }) => ({
    id,
    register: dna.register,
    shape: dna.shape,
    ground: dna.palette.ground,
    field: dna.palette.field,
    ink: dna.palette.ink,
    inkSoft: dna.palette.inkSoft,
    accent: dna.palette.accent,
    onAccent: dna.palette.onAccent,
    objects: dna.palette.objects,
    photo: cover,
    ...dna.sample,
    faceVar: FACE_VAR[dna.face.family],
    weight: dna.face.weight,
    style: dna.face.style,
  }));
  const occasions: HeroOccasion[] = entries.map(({ id, label, short, path, dna, count }) => ({
    id,
    label,
    short,
    path,
    register: REGISTER_LABEL[dna.register],
    mood: dna.mood,
    count,
    hero: dna.palette.hero,
    ambient: dna.ambient,
  }));

  const origin = configuredPublicOrigin();
  const structuredData = serializeJsonLd(
    jsonLdGraph([
      organizationJsonLd(origin),
      webSiteJsonLd(origin),
      softwareApplicationJsonLd(origin, currency),
    ]),
  );

  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
      <div className={occasionFaces}>
        <HomeHero cards={cards} occasions={occasions} total={discoverableTemplates.length} startHref={startHref} />
        <OccasionIndex entries={entries} />
      </div>
      <PersonalLinks />
      <div className="py-[clamp(56px,6.4vw,96px)]">
        <CapabilitiesMenu />
      </div>
      <Itinerary locale={locale} currency={currency} />
      <Testimonials />
      <PricingMenu locale={locale} currency={currency} />
      <FaqNotes />
      <div className="pb-[clamp(40px,5vw,72px)] pt-[clamp(56px,6.4vw,96px)]">
        <CreateCta wizard={startHref === '/create' ? quickStartTargets() : null} />
      </div>
    </SiteShell>
  );
}
