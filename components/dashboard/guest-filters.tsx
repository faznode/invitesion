import Link from 'next/link';
import { rsvpStatusLabel } from '@/lib/i18n';

export const RSVP_FILTERS = ['CONFIRMED', 'MAYBE', 'DECLINED', 'PENDING'] as const;
export type RsvpFilter = (typeof RSVP_FILTERS)[number];

/**
 * B.16 (D-098): whether the invitation was marked as sent to a guest. That is the stamp `guests.sent_at` and nothing
 * else: `unsent` is "Belum dikirim" (no stamp), `sent` is "Sudah dikirim". A copied link, an opened page or an answer is
 * neither; only manual Mark as sent writes the stamp.
 */
export const SENT_FILTERS = ['unsent', 'sent'] as const;
export type SentFilter = (typeof SENT_FILTERS)[number];

const SENT_LABEL: Record<SentFilter, { id: string; en: string }> = {
  unsent: { id: 'Belum dikirim', en: 'Not sent yet' },
  sent: { id: 'Sudah dikirim', en: 'Sent' },
};

const RSVP_TONE: Record<string, string> = {
  CONFIRMED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  MAYBE: 'bg-amber-50 text-amber-800 ring-amber-200',
  DECLINED: 'bg-rose-50 text-rose-700 ring-rose-200',
  PENDING: 'bg-slate-100 text-slate-600 ring-slate-200',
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
  en,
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
  en: boolean;
  sent?: SentFilter | null;
  sentCounts?: Record<SentFilter, number>;
}) {
  const href = (rsvp: RsvpFilter | null) => guestFilterHref(basePath, baseParams, { rsvp, sent, q });
  const chips = [
    { value: null, label: en ? 'All' : 'Semua', n: total },
    ...RSVP_FILTERS.map((value) => ({ value, label: rsvpStatusLabel(value, en ? 'en' : 'id'), n: counts[value] })),
  ];
  // There are two sending states and no "all" chip: choosing the chip in force again takes the filter off.
  const sendingChips = sending
    ? SENT_FILTERS.map((value) => ({
        value,
        label: SENT_LABEL[value][en ? 'en' : 'id'],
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
          {en ? 'Search guests' : 'Cari tamu'}
        </label>
        <input
          id="guest-q"
          name="q"
          type="search"
          defaultValue={q}
          maxLength={64}
          placeholder={en ? 'Name, number, or category…' : 'Nama, nomor, atau kategori…'}
          className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
        />
        <button type="submit" className="h-10 shrink-0 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          {en ? 'Search' : 'Cari'}
        </button>
      </form>
      <nav aria-label={en ? 'Filter by answer' : 'Filter jawaban RSVP'} className="flex flex-wrap gap-2">
        {chips.map((chip) => {
          const isActive = chip.value === active;
          return (
            <Link
              key={chip.label}
              href={href(chip.value)}
              aria-current={isActive ? 'page' : undefined}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ring-1 transition ${
                isActive ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {chip.label}
              <span className={`tabular-nums ${isActive ? 'text-white/80' : 'text-slate-500'}`}>{chip.n}</span>
            </Link>
          );
        })}
      </nav>
      {sendingChips.length > 0 && (
        <nav aria-label={en ? 'Filter by sending' : 'Filter pengiriman'} className="flex flex-wrap gap-2">
          {sendingChips.map((chip) => (
            <Link
              key={chip.value}
              href={chip.href}
              aria-current={chip.isActive ? 'true' : undefined}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ring-1 transition ${
                chip.isActive ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {chip.label}
              <span className={`tabular-nums ${chip.isActive ? 'text-white/80' : 'text-slate-500'}`}>{chip.n}</span>
            </Link>
          ))}
        </nav>
      )}
      {(active || sent || q) && (
        <p className="text-xs text-slate-500">{en ? `Showing ${shown} of ${total} guests` : `Menampilkan ${shown} dari ${total} tamu`}</p>
      )}
    </div>
  );
}
