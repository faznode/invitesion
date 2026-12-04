import type { Metadata } from 'next';
import { RegistryIndex } from '@/components/site/registry/registry-pages';

export const metadata: Metadata = {
  title: 'Features',
  description: 'What Invitesion does today, what is in a limited trial, and what it does not do.',
  alternates: { canonical: '/features' },
};

export default function FeaturesPage() {
  return <RegistryIndex category="features" />;
}
