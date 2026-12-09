import type { DetailConfig } from './detail-config';
import { GUEST_COPY, type GuestCopy } from './guest-copy';
import { safeImageSrc } from './image-url';

type EventCategory = NonNullable<NonNullable<DetailConfig['corporateProfile']>['eventCategory']>;

export type CorporateMark = { logo?: { src: string; alt: string }; category?: string };

/**
 * Logo and category of a corporate invitation, render-when-filled: null when neither would show. The logo is an upload
 * or an http(s) URL (`safeImageSrc`); any other stored scheme renders nothing.
 */
export function corporateMarkOf(
  input: { logoUrl?: string; eventCategory?: EventCategory; organisation?: string },
  copy: GuestCopy['corporate'] = GUEST_COPY.en.corporate,
): CorporateMark | null {
  const src = safeImageSrc(input.logoUrl);
  // G-018: the category in the page's words; "other" has no label on purpose, so the page shows no category for it.
  const category = input.eventCategory && input.eventCategory !== 'other' ? copy.categories[input.eventCategory] : undefined;
  if (!src && !category) return null;
  const organisation = input.organisation?.trim();
  return {
    logo: src ? { src, alt: organisation ? copy.logoOf(organisation) : copy.logoAlt } : undefined,
    category,
  };
}
