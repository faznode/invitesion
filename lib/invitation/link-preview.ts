import type { DetailConfig } from './detail-config';
import { invitationShareMetadata } from './preview-image';

/**
 * B.16, part 4: what a shared invitation link shows in a chat. WhatsApp reads `og:title`, `og:description` and
 * `og:image`, so the preview is built from `invitationShareMetadata`, the rule the guest page's own metadata uses:
 * the editor's card cannot show something the link does not.
 *
 * Pure: no request and no database. The image is the existing `og.png` route of the invitation, so the preview needs
 * no new public address. Read by the editor's card (`edit/editor-link-preview.tsx`), in the browser, from the content
 * as it is being edited.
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

/**
 * `inviteOnlyOn` is FLAG_INVITE_ONLY_EVENTS as the server reads it. The browser cannot read a flag, and the image's
 * address carries a hash of the date it shows, which that flag decides: the card hands the server's answer over.
 * Left out, the flag is read here (on the server).
 */
export function linkPreviewOf(
  invitation: { slug: string; eventType: string },
  config: DetailConfig,
  { origin, coverOnly = false, inviteOnlyOn }: { origin: string; coverOnly?: boolean; inviteOnlyOn?: boolean },
): LinkPreview {
  const { openGraph } = invitationShareMetadata(invitation, config, { coverOnly, inviteOnlyOn });
  const [image] = openGraph.images;
  return {
    // Throws for an origin that is no address: a preview under a made-up host would mislead.
    host: new URL(origin).host,
    title: openGraph.title,
    ...(openGraph.description ? { description: openGraph.description } : {}),
    image: { path: image.url, width: image.width, height: image.height, alt: image.alt },
  };
}

/**
 * The origin the app's own links carry (`getPublicOrigin` in `public-url.ts`, the one rule for it), when it is a site
 * address; else null, and the card is left out. Returned unchanged, so the address the card shows is built exactly as
 * the link a guest receives is built.
 */
export function siteAddressOrNull(origin: string): string | null {
  try {
    const { protocol } = new URL(origin);
    return protocol === 'http:' || protocol === 'https:' ? origin : null;
  } catch {
    return null;
  }
}
