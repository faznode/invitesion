import Link from 'next/link';
import { Manrope } from 'next/font/google';

/**
 * The Invitesion wordmark — one definition, used everywhere.
 *
 * The mark is live text: `invitesion` plus a full stop, set in Manrope ExtraBold. Its lettering, weight, tracking and
 * proportions are the owner's approved asset and never change here.
 *
 * Colour follows the platform palette (owner decision, 2026-12-02): the letters are the system ink and the full stop is
 * janur, the same yellow as the sparks, focus rings and selection, so the mark sits inside the design system instead of
 * carrying the retired rose. Both read through tokens declared at `:root` in `app/globals.css`.
 *
 * Two looks exist because the product already shipped two:
 * - `app` (default): the signed-in and auth surfaces. 800 weight, -0.08em tracking, ink inherited from the surface.
 * - `site`: the public mark, -0.03em tracking, ink pinned to the system ink so a section's colours cannot restyle it.
 *
 * This declaration is the one that preloads the face, on the pages that show the mark. The root layout declares the same
 * face without a preload since the fortieth session (D-129): it is every route's, and a guest's invitation page never
 * draws Manrope. Do not align the two again: preloading at the root sends 23.9 KiB to every invitation page, and
 * dropping the preload here makes the mark arrive late on every page that shows it.
 */
const wordmarkFont = Manrope({ subsets: ['latin'] });

const INK = 'var(--ink)';
const ACCENT = 'var(--janur)';

const APP_SIZES = { sm: 'text-[22px]', md: 'text-[29px]' } as const;
const SITE_SIZES = {
  sm: 'text-[20px]',
  md: 'text-[24px]',
  /** Footer scale: as wide as the sheet allows, same proportions. */
  display: 'text-[clamp(3.5rem,17vw,13.5rem)]',
} as const;

type Common = {
  /** Omit to render as plain text rather than a link. */
  href?: string | null;
  className?: string;
  onClick?: () => void;
};

type WordmarkProps =
  | (Common & { look?: 'app'; size?: keyof typeof APP_SIZES })
  | (Common & { look: 'site'; size?: keyof typeof SITE_SIZES });

export function Wordmark(props: WordmarkProps) {
  const { href = '/', className = '', onClick } = props;

  const mark =
    props.look === 'site' ? (
      <span
        className={`${wordmarkFont.className} font-extrabold leading-none tracking-[-0.03em] ${SITE_SIZES[props.size ?? 'sm']} ${className}`}
        style={{ color: INK }}
      >
        invitesion<span style={{ color: ACCENT }}>.</span>
      </span>
    ) : (
      <span
        className={`${wordmarkFont.className} font-extrabold leading-none tracking-[-0.08em] ${APP_SIZES[props.size ?? 'md']} ${className}`}
      >
        invitesion<span style={{ color: ACCENT }}>.</span>
      </span>
    );

  if (!href) return mark;

  return (
    <Link href={href} onClick={onClick} aria-label="Invitesion" className="inline-flex items-center">
      {mark}
    </Link>
  );
}
