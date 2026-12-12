import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { activeTemplateBySlug } from '@/lib/catalog/discovery';
import { isFlagOn } from '@/lib/flags';
import { getThemeArt } from '@/lib/invitation/theme-art';
import { catalogPreview } from '@/lib/invitation/theme-presentation';
import PreviewClient from './preview-client';

/**
 * A theme preview without sign-in, in the shape of a real digital invitation.
 * `?to=Guest+Name` personalises the gate, as the real invitation link
 * sent to a guest does.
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
    description: template.tagline,
  };
}

export default async function TemplatePreviewPage({ params, searchParams }: PageProps) {
  const [{ slug }, { to }] = await Promise.all([params, searchParams]);
  const template = activeTemplateBySlug(slug);
  if (!template) notFound();
  const guestName = typeof to === 'string' && to.trim() ? to.trim().slice(0, 60) : null;

  return (
    <PreviewClient
      template={catalogPreview(template)}
      artwork={getThemeArt(template)}
      guestName={guestName}
      wizard={isFlagOn('CREATION_WIZARD')}
    />
  );
}
