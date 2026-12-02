import type { Metadata } from 'next';
import { RegistryIndex } from '@/components/site/registry/registry-pages';

export const metadata: Metadata = {
  title: 'Event types',
  description: 'Digital invitations, personal links and RSVP for weddings, birthdays, family, business and community events.',
  alternates: { canonical: '/event-types' },
};

/** Lists `discoverableMarketingPages('event-types')`: hidden categories (lib/catalog/discovery.ts) never appear here. */
export default function EventTypesPage() {
  return <RegistryIndex category="event-types" />;
}
