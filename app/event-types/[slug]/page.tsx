import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getMarketingPage, marketingPageMetadata, marketingPages } from '../../marketing-registry';
import { RegistryDetail } from '@/components/site/registry/registry-pages';

// Only the addresses of the static parameters exist; every other address answers not found. The registry builds no
// page for an event type of an excluded category (B.12; ADR-O22, D-090), so those four addresses are among the others.
export const dynamicParams = false;
export function generateStaticParams() { return marketingPages['event-types'].map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const page = getMarketingPage('event-types', (await params).slug);
  return page ? marketingPageMetadata(page) : {};
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getMarketingPage('event-types', slug);
  if (!page) notFound();
  return <RegistryDetail page={page} />;
}
