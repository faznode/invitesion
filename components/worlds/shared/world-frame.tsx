import d from '@/components/site/dna.module.css';
import { dnaOf, dnaStyle } from '@/lib/catalog/dna';
import type { WorldId } from '@/lib/catalog/worlds';
import f from './frame.module.css';

const VOICE: Record<WorldId, string> = {
  weddings: f.weddings,
  birthdays: f.birthdays,
  'family-private': f.family,
  'business-organizations': f.business,
  'community-entertainment': f.community,
  rsvp: f.rsvp,
};

/**
 * Sets a world page in its occasion's DNA (`lib/catalog/dna.ts`): its ground and inks inline, its corner language and
 * tempo through `data-shape` / `data-tempo` (`components/site/dna.module.css`), and its type voice through the voice
 * class. `fontClass` is the world's next/font `variable` class, declared in that world's `type.ts` so only its own
 * route loads the file. Everything shared inside (buttons, chips, fields, the catalog) follows without its own copy.
 */
export function WorldFrame({ world, fontClass = '', children }: { world: WorldId; fontClass?: string; children: React.ReactNode }) {
  const dna = dnaOf(world);
  return (
    <div
      className={`${f.frame} ${d.dna} ${VOICE[world]} ${fontClass}`}
      data-world={world}
      data-register={dna.register}
      data-shape={dna.shape}
      data-tempo={dna.tempo}
      style={dnaStyle(dna) as React.CSSProperties}
    >
      {children}
    </div>
  );
}
