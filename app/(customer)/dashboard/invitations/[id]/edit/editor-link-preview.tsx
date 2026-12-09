'use client';

import { useState } from 'react';
import type { DetailConfig } from '@/lib/invitation/detail-config';
import { linkPreviewOf, type LinkPreview } from '@/lib/invitation/link-preview';
import { invitationPath } from '@/lib/invitation/public-path';

/** B.16, part 4: what the server tells the editor about the invitation's link; the browser can read none of it. */
export type EditorLink = {
  slug: string;
  /** The origin the app's own links carry (`getPublicOrigin`). */
  origin: string;
  /** Whether the image route answers: it serves a published invitation only. */
  imageServed: boolean;
  /** FLAG_INVITE_ONLY_EVENTS as the server reads it, so the browser's preview is the server's. */
  inviteOnlyOn: boolean;
};

/** Content that is half typed (a date, a time zone) can fail the rule; the editor must not fail with it. */
function previewOrNull(link: EditorLink, eventType: string, config: DetailConfig, coverOnly: boolean): LinkPreview | null {
  try {
    return linkPreviewOf({ slug: link.slug, eventType }, config, { origin: link.origin, coverOnly, inviteOnlyOn: link.inviteOnlyOn });
  } catch {
    return null;
  }
}

/**
 * B.16, part 4: how the invitation's link looks when it is sent in a chat. Read-only: it shows what `linkPreviewOf`
 * gives for the content as it is being edited, so the title and the text follow each keystroke. The image is the
 * invitation's own `og.png` route, which draws the SAVED invitation and answers for a published one only.
 *
 * `coverOnly` is the passcode's state as it was when the page was opened: the passcode card saves on its own, so a
 * change made there shows here after the page is opened again.
 */
export function LinkPreviewCard({ link, eventType, config, coverOnly, dirty }: { link: EditorLink; eventType: string; config: DetailConfig; coverOnly: boolean; dirty: boolean }) {
  const preview = previewOrNull(link, eventType, config, coverOnly);
  const livePath = preview?.image.path ?? null;
  // The image's address carries a hash of what the image shows. Asked for under the address of unsaved content, the
  // route would answer with the old picture and the browser would keep it under the new address, after the save too.
  // So the address follows the content only while nothing is unsaved.
  const [savedPath, setSavedPath] = useState(livePath);
  if (!dirty && livePath && savedPath !== livePath) setSavedPath(livePath);

  if (!preview) {
    return <p className="text-pretty text-sm leading-6 text-slate-500">The preview returns once the field you are editing is complete.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <figure className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
        {link.imageServed && savedPath ? (
          <img
            src={savedPath}
            alt={preview.image.alt}
            width={preview.image.width}
            height={preview.image.height}
            loading="lazy"
            decoding="async"
            className="aspect-[1200/630] h-auto w-full bg-slate-200 object-cover"
          />
        ) : (
          <div className="flex aspect-[1200/630] items-center justify-center bg-slate-100 p-4 text-center text-xs leading-5 text-slate-500">
            The image appears here once the invitation is published.
          </div>
        )}
        <figcaption className="flex flex-col gap-1 border-t border-slate-200 p-3">
          <span className="line-clamp-2 text-pretty text-sm font-semibold text-slate-900">{preview.title}</span>
          {preview.description ? <span className="line-clamp-3 text-xs leading-5 text-slate-600">{preview.description}</span> : null}
          <span className="text-xs text-slate-500">{preview.host}</span>
        </figcaption>
      </figure>
      <p className="break-all text-xs font-medium text-slate-700">
        {link.origin}
        {invitationPath(link.slug)}
      </p>
      <ul className="flex list-disc flex-col gap-1 pl-4 text-pretty text-xs leading-5 text-slate-500">
        {link.imageServed && dirty ? <li>The image shows the last saved version; the title and the text follow what you type.</li> : null}
        {coverOnly ? <li>A passcode protects this invitation, so a chat shows the cover only: no opening text and no date.</li> : null}
        <li>The title is the page title of the invitation; without one, it is the kind of event and the names. The text under it is the opening text.</li>
        <li>Search engines are asked not to list the invitation: only people who have the link reach it.</li>
      </ul>
    </div>
  );
}
