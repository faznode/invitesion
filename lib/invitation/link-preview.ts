import type { DetailConfig } from './detail-config';
import { invitationShareMetadata } from './preview-image';

/**
 * B.16, part 4: what a shared invitation link shows in a chat. WhatsApp reads `og:title`, `og:description` and
 * `og:image`, so the preview is built from `invitationShareMetadata`, the rule the guest page's own metadata uses:
 * the editor's card cannot show something the link does not.
 *
 * Pure: no request and no database. The image is the existing `og.png` route of the invitation, so the preview needs
 * no new public address. Nothing imports this yet: the card in the editor is the next item of the step.
 */
export type LinkPreview = {
  /** The site's host, as a chat shows it with the title (`invitesion.example`). */
  host: string;
  title: string;
  /** The opening text. Absent when the host wrote none, and for a passcode-protected invitation. */
  description?: string;
  /** The preview image: a path of this site, with its size and its text alternative. */
  image: { path: string; width: number; height: number; alt: string };
};

export function linkPreviewOf(
  invitation: { slug: string; eventType: string },
  config: DetailConfig,
  { origin, coverOnly = false }: { origin: string; coverOnly?: boolean },
): LinkPreview {
  const { openGraph } = invitationShareMetadata(invitation, config, { coverOnly });
  const [image] = openGraph.images;
  return {
    // Throws for an origin that is no address: a preview under a made-up host would mislead.
    host: new URL(origin).host,
    title: openGraph.title,
    ...(openGraph.description ? { description: openGraph.description } : {}),
    image: { path: image.url, width: image.width, height: image.height, alt: image.alt },
  };
}
