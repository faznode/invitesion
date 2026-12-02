import type { Metadata } from 'next';
import { RegistryIndex } from '@/components/site/registry/registry-pages';

export const metadata: Metadata = {
  title: 'Resources',
  description: 'The help centre, privacy and security, and how to reach the Invitesion team.',
  alternates: { canonical: '/resources' },
};

export default function ResourcesPage() {
  return <RegistryIndex category="resources" />;
}
