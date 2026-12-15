import Link from 'next/link';
import { rsvpStatusLabel } from '@/lib/i18n';

export const RSVP_FILTERS = ['CONFIRMED', 'MAYBE', 'DECLINED', 'PENDING'] as const;
export type RsvpFilter = (typeof RSVP_FILTERS)[number];

/**
 * B.16 (D-098): whether the invitation was marked as sent to a guest. That is the stamp `guests.sent_at` and nothing
 * else: `unsent` is "Not sent yet" (no stamp), `sent` is "Sent". A copied link, an opened page or an answer is
 * neither; only manual Mark as sent writes the stamp.
 */
export const SENT_FILTERS = ['unsent', 'sent'] as const;
export type SentFilter = (typeof SENT_FILTERS)[number];

const SENT_LABEL: Record<SentFilter, string> = { unsent: 'Not sent yet', sent: 'Sent' };

const RSVP_TONE: Record<string, string> = {
  CONFIRMED: 'bg-mint/55 text-yes ring-yes/25',
  MAYBE: 'bg-butter/65 text-maybe ring-maybe/30',
  DECLINED: 'bg-blush/60 text-no ring-no/25',
  PENDING: 'bg-muted text-muted-foreground ring-border',
};

export function rsvpTone(status: string): string {
  return RSVP_TONE[status] ?? RSVP_TONE.PENDING;
}

/**
 * Large guest lists (300+ for a wedding) need narrowing: an answer and a sending state from the URL, and a typed name,
 * number, or category. A value the list does not know is no filter, never an error.
 */
export function readGuestFilter(query: { rsvp?: string; q?: string; sent?: string }): { rsvp: RsvpFilter | null; needle: string; sent: SentFilter | null } {
  const rsvp = RSVP_FILTERS.find((status) => status === query.rsvp) ?? null;
  const needle = typeof query.q === 'string' ? query.q.trim().slice(0, 64) : '';
  const sent = SENT_FILTERS.find((value) => value === query.sent) ?? null;
  return { rsvp, needle, sent };
}

/** A guest is listed when the answer, the sending state and the search all match; a filter that is off matches everyone. */
export function filterGuests<T extends { name: string | null; phone: string | null; category: string | null; rsvpStatus: string; sentAt?: Date | null }>(
  rows: T[],
  rsvp: RsvpFilter | null,
  needle: string,
  sent: SentFilter | null = null,
): T[] {
  const lowered = needle.toLowerCase();
  return rows.filter(
    (guest) =>
      (!rsvp || guest.rsvpStatus === rsvp) &&
      (!sent || (sent === 'sent') === Boolean(guest.sentAt)) &&
      (!lowered || [guest.name, guest.phone, guest.category].some((value) => value?.toLowerCase().includes(lowered))),
  );
}

/** What each sending chip would list, counted over the whole list as the answer chips are. */
export function sentCounts(rows: readonly { sentAt?: Date | null }[]): Record<SentFilter, number> {
  const sent = rows.reduce((n, guest) => n + (guest.sentAt ? 1 : 0), 0);
  return { unsent: rows.length - sent, sent };
}

/** The list's address with these filters. Every chip builds its link here and nowhere else, so no chip drops a filter. */
export function guestFilterHref(
  basePath: string,
  baseParams: Record<string, string>,
  filter: { rsvp: RsvpFilter | null; sent: SentFilter | null; q: string },
): string {
  const params = new URLSearchParams(baseParams);
  if (filter.rsvp) params.set('rsvp', filter.rsvp);
  if (filter.sent) params.set('sent', filter.sent);
  if (filter.q) params.set('q', filter.q);
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

const CHIP_BASE =
  'inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold ring-1 transition-[background-color,color,transform] duration-150 ease-[var(--ease-spring)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none';
const CHIP_ACTIVE = 'bg-primary text-primary-foreground ring-primary';
const CHIP_IDLE = 'bg-card text-foreground ring-border hover:bg-muted hover:ring-foreground/20';

/**
 * Search plus answer chips for one invitation's list, and the two sending chips when their counts are passed. Every link
 * and the form keep `baseParams` (for example the invitation being managed) and the other filters in force, so
 * filtering never silently switches which list is shown.
 */
export function GuestFilters({
  basePath,
  baseParams = {},
  counts,
  total,
  active,
  q,
  shown,
  sent = null,
  sentCounts: sending,
}: {
  basePath: string;
  baseParams?: Record<string, string>;
  counts: Record<RsvpFilter, number>;
  total: number;
  active: RsvpFilter | null;
  q: string;
  shown: number;
  sent?: SentFilter | null;
  sentCounts?: Record<SentFilter, number>;
}) {
  const href = (rsvp: RsvpFilter | null) => guestFilterHref(basePath, baseParams, { rsvp, sent, q });
  const chips = [
    { value: null, label: 'All', n: total },
    ...RSVP_FILTERS.map((value) => ({ value, label: rsvpStatusLabel(value), n: counts[value] })),
  ];
  // There are two sending states and no "all" chip: choosing the chip in force again takes the filter off.
  const sendingChips = sending
    ? SENT_FILTERS.map((value) => ({
        value,
        label: SENT_LABEL[value],
        n: sending[value],
        isActive: value === sent,
        href: guestFilterHref(basePath, baseParams, { rsvp: active, sent: value === sent ? null : value, q }),
      }))
    : [];

  return (
    <div className="flex flex-col gap-3">
      <form method="get" action={basePath} role="search" className="flex gap-2">
        {Object.entries(baseParams).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        {active && <input type="hidden" name="rsvp" value={active} />}
        {sent && <input type="hidden" name="sent" value={sent} />}
        <label htmlFor="guest-q" className="sr-only">
          Search guests
        </label>
        <input
          id="guest-q"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={64}
          placeholder="Name, number, or category…"
          className="h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground transition-[border-color] duration-150 focus-visible:border-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
        />
        <button
          type="submit"
          className="h-11 min-h-11 shrink-0 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
        >
          Search
        </button>
      </form>
      <nav aria-label="Filter by answer" className="flex flex-wrap gap-2">
        {chips.map((chip) => {
          const isActive = chip.value === active;
          return (
            <Link
              key={chip.label}
              href={href(chip.value)}
              aria-current={isActive ? 'page' : undefined}
              className={`${CHIP_BASE} ${isActive ? CHIP_ACTIVE : CHIP_IDLE}`}
            >
              {chip.label}
              <span className={`tabular-nums ${isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>{chip.n}</span>
            </Link>
          );
        })}
      </nav>
      {sendingChips.length > 0 && (
        <nav aria-label="Filter by sending" className="flex flex-wrap gap-2">
          {sendingChips.map((chip) => (
            <Link
              key={chip.value}
              href={chip.href}
              aria-current={chip.isActive ? 'true' : undefined}
              className={`${CHIP_BASE} ${chip.isActive ? CHIP_ACTIVE : CHIP_IDLE}`}
            >
              {chip.label}
              <span className={`tabular-nums ${chip.isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>{chip.n}</span>
            </Link>
          ))}
        </nav>
      )}
      {(active || sent || q) && (
        <p role="status" className="text-xs font-medium text-muted-foreground tabular-nums">
          {`Showing ${shown} of ${total} guests`}
        </p>
      )}
    </div>
  );
}
