/**
 * The occasion glyphs: one per world, drawn for Invitesion on a 24px grid with a 1.75 stroke and round caps and joins,
 * the same optical weight as the lucide icons used for controls, so the two sets sit together.
 *
 * - weddings: two rings and the stone
 * - birthdays: a cake with one candle lit
 * - family-private: a house with a heart at the door
 * - business-organizations: a name badge on its lanyard
 * - community-entertainment: bunting on a string
 * - rsvp: a reply card, ticked
 *
 * Decorative by default (`aria-hidden`); pass `label` when the glyph is the only name a control has.
 */

export type OccasionGlyph =
  | 'weddings'
  | 'birthdays'
  | 'family-private'
  | 'business-organizations'
  | 'community-entertainment'
  | 'rsvp';

const PATHS: Record<OccasionGlyph, React.ReactNode> = {
  weddings: (
    <>
      <circle cx="8.6" cy="15" r="5" />
      <circle cx="15.4" cy="15" r="5" />
      <path d="M8.6 4.6 L10.6 6.9 L8.6 9.4 L6.6 6.9 Z" />
    </>
  ),
  birthdays: (
    <>
      <path d="M4.5 13.5 a2 2 0 0 1 2-2 h11 a2 2 0 0 1 2 2 V20 h-15 Z" />
      <path d="M4.5 15.2 c1.25 1.1 2.5 1.1 3.75 0 s2.5-1.1 3.75 0 s2.5 1.1 3.75 0 s2.5-1.1 3.75 0" />
      <path d="M12 8 V11.5" />
      <path d="M12 3.3 c1.25 1.35 1.45 2.65 0 3.6 c-1.45-0.95-1.25-2.25 0-3.6 Z" />
      <path d="M3 20 H21" />
    </>
  ),
  'family-private': (
    <>
      <path d="M4 10.6 L12 4 L20 10.6 V19 a1 1 0 0 1-1 1 H5 a1 1 0 0 1-1-1 Z" />
      <path d="M12 17.2 c-2.7-1.65-3.7-3.1-3.2-4.4 c0.45-1.15 2-1.45 3.2-0.2 c1.2-1.25 2.75-0.95 3.2 0.2 c0.5 1.3-0.5 2.75-3.2 4.4 Z" />
    </>
  ),
  'business-organizations': (
    <>
      <path d="M8 2.5 L12 8 L16 2.5" />
      <rect x="6.5" y="8" width="11" height="13.5" rx="2.2" />
      <circle cx="12" cy="13" r="2" />
      <path d="M9.5 17.6 H14.5" />
    </>
  ),
  'community-entertainment': (
    <>
      <path d="M2.5 5.5 Q12 10 21.5 5.5" />
      <path d="M5.2 6.6 L7.25 12.6 L9.3 7.5" />
      <path d="M10 7.7 L12 13.6 L14 7.7" />
      <path d="M14.7 7.5 L16.75 12.6 L18.8 6.6" />
      <path d="M7.5 18 h0.01 M12 19.5 h0.01 M16.5 18 h0.01" />
    </>
  ),
  rsvp: (
    <>
      <rect x="4" y="4.5" width="16" height="15" rx="2.5" />
      <path d="M8.2 12.4 L10.9 15 L15.8 9.6" />
    </>
  ),
};

export function OccasionIcon({
  glyph,
  size = 24,
  className = '',
  label,
}: {
  glyph: OccasionGlyph;
  size?: number;
  className?: string;
  label?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {PATHS[glyph]}
    </svg>
  );
}
