import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isDiscoverableTemplate } from '@/lib/catalog/discovery';
import { isFlagOn } from '@/lib/flags';
import { getTemplateBySlug } from '@/lib/invitation/templates';
import { getLocale } from '@/lib/locale-server';
import PreviewClient from './preview-client';

/**
 * Preview tema tanpa login, meniru undangan digital sungguhan.
 * Mendukung ?to=Nama+Tamu untuk personalisasi gate — sama seperti
 * link undangan asli yang dibagikan ke tamu.
 */

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ to?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const template = getTemplateBySlug(slug);
  if (!template) return { title: 'Design preview' };
  return {
    // The root layout's title template adds the brand.
    title: `${template.name}, a design preview`,
    description: template.tagline.en,
    // A hidden category's design keeps its URL for links already shared, but search engines are asked not to list it.
    robots: isDiscoverableTemplate(template) ? undefined : { index: false, follow: true },
  };
}

export default async function TemplatePreviewPage({ params, searchParams }: PageProps) {
  const [{ slug }, { to }] = await Promise.all([params, searchParams]);
  const template = getTemplateBySlug(slug);
  if (!template) notFound();
  const locale = await getLocale();
  const guestName = typeof to === 'string' && to.trim() ? to.trim().slice(0, 60) : null;

  return (
    <PreviewClient
      template={template}
      locale={locale === 'en' ? 'en' : 'id'}
      guestName={guestName}
      wizard={isFlagOn('CREATION_WIZARD')}
    />
  );
}
