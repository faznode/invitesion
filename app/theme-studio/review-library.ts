import { indexMoodLibraries } from '@/lib/invitation/mood-catalog';
import sample from '@/tools/template-harness/fixtures/royal-garden/bank.json';
import register from '@/tools/template-harness/fixtures/royal-garden/register.json';

// No database, catalog enrollment or purchase rights: this is an isolated, synthetic development proof.
export function reviewLibrary() {
  if (process.env.NODE_ENV !== 'development') return null;
  return indexMoodLibraries([sample], register).banks.get('royal-garden') ?? null;
}

export function reviewDerivative(id: string) {
  const offer = reviewLibrary()?.offers.find((item) => item.id === id);
  if (!offer) return null;
  const motion = offer.kind === 'motion';
  return { name: `${offer.id}.${motion ? 'webm' : 'webp'}`, type: motion ? 'video/webm' : 'image/webp' };
}
