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
 * Gives a world page its own type voice. `fontClass` is the world's next/font `variable` class (declared in that world's
 * `type.ts`, so only its own route loads the file); the voice class maps the face onto the shared heading tokens.
 */
export function WorldFrame({ world, fontClass = '', children }: { world: WorldId; fontClass?: string; children: React.ReactNode }) {
  return (
    <div className={`${f.frame} ${VOICE[world]} ${fontClass}`} data-world={world}>
      {children}
    </div>
  );
}
