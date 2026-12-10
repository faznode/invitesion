/**
 * Announcements: what the admin console says to visitors of the public site (owner, 2026-12-10; ADR-O38).
 *
 * Nothing a visitor reads is written in code. Every announcement is a row the console manages
 * (`lib/announcements/store.ts`): a discount, a new design, an emergency notice, or plain information. This file is
 * the rule the console, the public read and the browser share, and it has no dependency, so each of them can use it.
 *
 * Two placements, chosen per announcement in the console:
 * - `strip`: one line in the header area of every public page, for light information.
 * - `popup`: a modal in the middle of the screen that a visitor closes, for a discount or a new design (ADR-O40).
 *
 * Both are shown inside the dashboard too (ADR-O40): a signed-in host reads what every public page shows and can
 * close either one. An announcement limited to occasion pages stays on those pages.
 *
 * An announcement never changes a price. A discount is a coupon or a change of `lib/pricing.ts`; an announcement may
 * only say what the price list and the checkout really do.
 */
export const PLACEMENTS = ['strip', 'popup'] as const;
export type Placement = (typeof PLACEMENTS)[number];

/** What kind of news it is. The tone picks the colours; an urgent notice is shown before any other. */
export const TONES = ['info', 'promotion', 'release', 'urgent'] as const;
export type Tone = (typeof TONES)[number];

export const ANNOUNCEMENT_LIMITS = { stripMessage: 110, popupMessage: 280, title: 60, linkLabel: 28, linkPath: 200 } as const;

export type Announcement = {
  id: number;
  /** Changes with every edit of the words, so a visitor who closed the earlier wording is shown the new one. */
  version: number;
  placement: Placement;
  tone: Tone;
  /** A pop-up's heading; a strip has none. */
  title: string | null;
  message: string;
  /** Where it leads: a path of this site. */
  cta: { label: string; href: string } | null;
  /** The occasion worlds it is shown on (D-123); null shows it on every public page. */
  worlds: readonly string[] | null;
  /** ISO instants. A missing start is "from the moment it is published"; a missing end is "until it is switched off". */
  startsAt: string | null;
  endsAt: string | null;
  /** A pop-up can always be closed; a strip can be pinned, for a notice every visitor must see. */
  dismissible: boolean;
};

export type AnnouncementInput = {
  placement: Placement;
  tone: Tone;
  title: string | null;
  message: string;
  ctaLabel: string | null;
  ctaHref: string | null;
  worlds: string[] | null;
  startsAt: Date | null;
  endsAt: Date | null;
  dismissible: boolean;
};

export type AnnouncementFault =
  | 'placement'
  | 'tone'
  | 'message'
  | 'message_long'
  | 'title'
  | 'title_long'
  | 'link'
  | 'link_long'
  | 'link_path'
  | 'worlds'
  | 'window_format'
  | 'window';

export type AnnouncementFields = Partial<
  Record<'placement' | 'tone' | 'title' | 'message' | 'ctaLabel' | 'ctaHref' | 'startsAt' | 'endsAt' | 'dismissible', string | undefined>
>;

const isPlacement = (value: unknown): value is Placement => PLACEMENTS.includes(value as Placement);
const isTone = (value: unknown): value is Tone => TONES.includes(value as Tone);

/** A path of this site: one leading slash, so a link can never leave the site or name a protocol. */
const isSitePath = (value: string) => /^\/(?!\/)[^\s\\]*$/.test(value);

const oneLine = (value: string | undefined) => (value ?? '').replace(/\s+/g, ' ').trim();

const WIB_INPUT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/** A `datetime-local` value, read as WIB (UTC+7): the clock the console shows everywhere. */
export function instantOfWibInput(value: string): Date | null {
  if (!WIB_INPUT.test(value)) return null;
  const instant = new Date(`${value}:00+07:00`);
  return Number.isNaN(instant.getTime()) ? null : instant;
}

/** The same instant as a `datetime-local` value in WIB, to fill the console's form again. */
export function wibInputOf(instant: Date): string {
  return new Date(instant.getTime() + WIB_OFFSET_MS).toISOString().slice(0, 16);
}

/**
 * What the console's form means, or the first fault in it. `worlds` are the ticked occasion worlds; none ticked shows
 * the announcement on every public page.
 */
export function parseAnnouncementInput(
  fields: AnnouncementFields,
  worlds: readonly string[],
  knownWorlds: readonly string[],
): { ok: true; value: AnnouncementInput } | { ok: false; error: AnnouncementFault } {
  const fail = (error: AnnouncementFault) => ({ ok: false as const, error });
  const placement = fields.placement;
  if (!isPlacement(placement)) return fail('placement');
  const tone = fields.tone;
  if (!isTone(tone)) return fail('tone');

  const message = oneLine(fields.message);
  if (message.length === 0) return fail('message');
  if (message.length > (placement === 'strip' ? ANNOUNCEMENT_LIMITS.stripMessage : ANNOUNCEMENT_LIMITS.popupMessage)) return fail('message_long');

  const title = oneLine(fields.title);
  if (placement === 'popup' && title.length === 0) return fail('title');
  if (title.length > ANNOUNCEMENT_LIMITS.title) return fail('title_long');

  const ctaLabel = oneLine(fields.ctaLabel);
  const ctaHref = (fields.ctaHref ?? '').trim();
  if ((ctaLabel.length === 0) !== (ctaHref.length === 0)) return fail('link');
  if (ctaLabel.length > ANNOUNCEMENT_LIMITS.linkLabel || ctaHref.length > ANNOUNCEMENT_LIMITS.linkPath) return fail('link_long');
  if (ctaHref.length > 0 && !isSitePath(ctaHref)) return fail('link_path');

  if (worlds.some((world) => !knownWorlds.includes(world))) return fail('worlds');

  const typedStart = (fields.startsAt ?? '').trim();
  const typedEnd = (fields.endsAt ?? '').trim();
  const startsAt = typedStart === '' ? null : instantOfWibInput(typedStart);
  const endsAt = typedEnd === '' ? null : instantOfWibInput(typedEnd);
  if ((typedStart !== '' && !startsAt) || (typedEnd !== '' && !endsAt)) return fail('window_format');
  if (startsAt && endsAt && !(startsAt.getTime() < endsAt.getTime())) return fail('window');

  return {
    ok: true,
    value: {
      placement,
      tone,
      title: placement === 'popup' ? title : null,
      message,
      ctaLabel: ctaLabel || null,
      ctaHref: ctaHref || null,
      worlds: worlds.length > 0 ? [...new Set(worlds)] : null,
      startsAt,
      endsAt,
      dismissible: placement === 'popup' ? true : fields.dismissible === 'on',
    },
  };
}

/** A stored row, as the public read hands it over. */
export type AnnouncementRow = {
  id: number;
  placement: string;
  tone: string;
  title: string | null;
  message: string;
  ctaLabel: string | null;
  ctaHref: string | null;
  worlds: string[] | null;
  startsAt: Date | null;
  endsAt: Date | null;
  dismissible: boolean;
  updatedAt: Date;
};

/** What a visitor's browser receives for a row; nothing for a row whose placement or tone this code does not know. */
export function announcementOfRow(row: AnnouncementRow): Announcement | null {
  if (!isPlacement(row.placement) || !isTone(row.tone)) return null;
  return {
    id: row.id,
    version: row.updatedAt.getTime(),
    placement: row.placement,
    tone: row.tone,
    title: row.title,
    message: row.message,
    cta: row.ctaLabel && row.ctaHref && isSitePath(row.ctaHref) ? { label: row.ctaLabel, href: row.ctaHref } : null,
    worlds: row.worlds && row.worlds.length > 0 ? row.worlds : null,
    startsAt: row.startsAt ? row.startsAt.toISOString() : null,
    endsAt: row.endsAt ? row.endsAt.toISOString() : null,
    dismissible: row.placement === 'popup' ? true : row.dismissible,
  };
}

const timeOf = (instant: string | null) => (instant === null ? null : Date.parse(instant));

/** Open from its start, closed at its end; a missing bound does not limit it. */
export function isOpen(announcement: Pick<Announcement, 'startsAt' | 'endsAt'>, now: Date): boolean {
  const at = now.getTime();
  const start = timeOf(announcement.startsAt);
  const end = timeOf(announcement.endsAt);
  return (start === null || start <= at) && (end === null || at < end);
}

/** One that names occasion worlds shows on those pages only: a business visitor is not shown a wedding offer (D-123). */
export function showsOn(announcement: Pick<Announcement, 'worlds'>, world: string | undefined): boolean {
  return announcement.worlds === null || (world !== undefined && announcement.worlds.includes(world));
}

/**
 * The one announcement a placement shows on a page: an urgent notice before anything else, then the one that opened
 * last. One a visitor closed is left out, unless it is pinned.
 *
 * `everyOneCloses` is the dashboard's rule (ADR-O40, the owner's word: a host closes it as they want): there a pinned
 * strip carries a close button too, so one a host closed is left out whether it is pinned or not.
 */
export function openAnnouncement(
  list: readonly Announcement[],
  placement: Placement,
  world: string | undefined,
  now: Date,
  closed: (announcement: Announcement) => boolean = () => false,
  everyOneCloses = false,
): Announcement | null {
  const open = list.filter(
    (announcement) =>
      announcement.placement === placement &&
      showsOn(announcement, world) &&
      isOpen(announcement, now) &&
      !((announcement.dismissible || everyOneCloses) && closed(announcement)),
  );
  const urgency = (announcement: Announcement) => (announcement.tone === 'urgent' ? 1 : 0);
  const opened = (announcement: Announcement) => timeOf(announcement.startsAt) ?? announcement.version;
  return [...open].sort((a, b) => urgency(b) - urgency(a) || opened(b) - opened(a) || b.id - a.id)[0] ?? null;
}

/** The name a visitor's browser remembers a closed announcement under. */
export const dismissalKey = (announcement: Pick<Announcement, 'id' | 'version'>) => `announcement-closed:${announcement.id}:${announcement.version}`;

export type AnnouncementState = 'live' | 'scheduled' | 'ended' | 'off';

/** What the console's list says about a row at `now`. */
export function stateOf(row: { active: boolean; startsAt: Date | null; endsAt: Date | null }, now: Date): AnnouncementState {
  if (row.endsAt && row.endsAt.getTime() <= now.getTime()) return 'ended';
  if (!row.active) return 'off';
  return row.startsAt && row.startsAt.getTime() > now.getTime() ? 'scheduled' : 'live';
}
