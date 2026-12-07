import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { activeTemplateBySlug } from '@/lib/catalog/discovery';
import { isFlagOn } from '@/lib/flags';
import { getLocale } from '@/lib/locale-server';
import PreviewClient from './preview-client';

/**
 * Preview tema tanpa login, meniru undangan digital sungguhan.
 * Mendukung ?to=Nama+Tamu untuk personalisasi gate — sama seperti
 * link undangan asli yang dibagikan ke tamu.
 *
 * B.12 (ADR-O22, D-090): an excluded category has no public page. Its template's address answers not found, exactly as
 * an unknown slug does; there is no "kept out of search but still open" state. A published invitation made from such
 * a template is a different address (`/i/<slug>`) and keeps answering for its active period (ADR-O24).
 */

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ to?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const template = activeTemplateBySlug(slug);
  if (!template) return { title: 'Design preview' };
  return {
    // The root layout's title template adds the brand.
    title: `${template.name}, a design preview`,
    description: template.tagline.en,
  };
}

export default async function TemplatePreviewPage({ params, searchParams }: PageProps) {
  const [{ slug }, { to }] = await Promise.all([params, searchParams]);
  const template = activeTemplateBySlug(slug);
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
