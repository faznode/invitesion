import type { Metadata } from 'next';
import { RegistryIndex } from '@/components/site/registry/registry-pages';

export const metadata: Metadata = {
  title: 'Event types',
  description: 'Digital invitations, personal links and RSVP for weddings, birthdays, family, business and community events.',
  alternates: { canonical: '/event-types' },
};

/** Lists `marketingPages['event-types']`: the registry builds no page for an excluded category (B.12), so none appears here. */
export default function EventTypesPage() {
  return <RegistryIndex category="event-types" />;
}
