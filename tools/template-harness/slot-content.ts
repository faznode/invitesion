import { HOST_IMAGE_PATHS, hostContentFields } from '../../lib/invitation/customization';
import type { Manifest } from './schema';

/**
 * ADR-O31 on the harness side: every slot a design declares is content its host can change.
 *
 * A manifest names its slots in the harness's own vocabulary (`couple.first`, `event.venue`). This is the one map from
 * that vocabulary to the invitation's content fields (`hostContentFields()` in `lib/invitation/customization.ts`). A
 * slot outside the map is a text or an image the editor cannot fill, and the `customization` gate fails the design.
 * A new slot key enters here in the change that names the content field behind it.
 */

/** The guest's own name: it comes from the guest list (the `personalization` gate), not from the host's content. */
export const GUEST_NAME_SLOT = 'guest.name';

export const SLOT_CONTENT: Readonly<Record<string, string>> = {
  // The couple in the order the host chose (`couple.displayOrder`); each name is the host's own text.
  'couple.first': 'couple.bride.nickName',
  'couple.second': 'couple.groom.nickName',
  'event.title': 'events.title',
  'event.date': 'events.startAt',
  'event.time': 'events.startAt',
  'event.venue': 'events.venueName',
  'events.firstStartAt': 'events.startAt',
};

/** What is wrong with a manifest's slots under ADR-O31; nothing when every slot is content the host can change. */
export function slotContentIssues(manifest: Pick<Manifest, 'sections' | 'assets'>): string[] {
  const content = new Set(hostContentFields().map((field) => field.key));
  const images = new Set<string>(HOST_IMAGE_PATHS);
  const assetIds = new Set(manifest.assets.map((asset) => asset.id));
  const issues: string[] = [];
  for (const section of manifest.sections) {
    for (const slot of section.slots) {
      const where = `${section.id}: slot ${slot.key}`;
      // A slot is the host's and an asset is the design's; one name for both would let either replace the other.
      if (assetIds.has(slot.key)) issues.push(`${where} has the id of one of the design's own assets`);
      if (slot.key === GUEST_NAME_SLOT) {
        if (slot.kind !== 'text') issues.push(`${where} is the guest's name and must be text`);
        continue;
      }
      const field = SLOT_CONTENT[slot.key];
      if (!field) {
        issues.push(`${where} is no content field of an invitation, so its host could not change it (add it to SLOT_CONTENT with its field)`);
        continue;
      }
      if (!content.has(field)) issues.push(`${where} maps to ${field}, which a guest page does not show as content`);
      const isImage = images.has(field);
      if (slot.kind === 'image' && !isImage) issues.push(`${where} is an image, and ${field} is not an image the host supplies`);
      if (slot.kind !== 'image' && isImage) issues.push(`${where} is ${slot.kind}, and ${field} is an image the host supplies`);
    }
  }
  return issues;
}
