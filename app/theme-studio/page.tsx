import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Wordmark } from '@/components/brand/wordmark';
import { ThemeStudio } from '@/components/theme-studio/studio';
import { reviewLibrary } from './review-library';

export const metadata: Metadata = {
  title: 'Theme studio', description: 'Review a theme and its included and premium asset choices.',
  robots: { index: false, follow: false },
};

export default function ThemeStudioPage() {
  const library = reviewLibrary();
  if (!library) notFound();
  return (
    <ThemeStudio key={library.scope.templateId} bank={library} name="Royal Garden" mood="Javanese"
      brand={<Wordmark size="sm" href="/" />} />
  );
}
