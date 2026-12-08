import Link from 'next/link';
import { rsvpStatusLabel } from '@/lib/i18n';

export const RSVP_FILTERS = ['CONFIRMED', 'MAYBE', 'DECLINED', 'PENDING'] as const;
export type RsvpFilter = (typeof RSVP_FILTERS)[number];

const RSVP_TONE: Record<string, string> = {
  CONFIRMED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  MAYBE: 'bg-amber-50 text-amber-800 ring-amber-200',
  DECLINED: 'bg-rose-50 text-rose-700 ring-rose-200',
  PENDING: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export function rsvpTone(status: string): string {
  return RSVP_TONE[status] ?? RSVP_TONE.PENDING;
}

/** Large guest lists (300+ for a wedding) need narrowing: an answer from the URL and a typed name, number, or category. */
export function readGuestFilter(query: { rsvp?: string; q?: string }): { rsvp: RsvpFilter | null; needle: string } {
  const rsvp = RSVP_FILTERS.find((status) => status === query.rsvp) ?? null;
  const needle = typeof query.q === 'string' ? query.q.trim().slice(0, 64) : '';
  return { rsvp, needle };
}

export function filterGuests<T extends { name: string | null; phone: string | null; category: string | null; rsvpStatus: string }>(
  rows: T[],
  rsvp: RsvpFilter | null,
  needle: string,
): T[] {
  const lowered = needle.toLowerCase();
  return rows.filter(
    (guest) =>
      (!rsvp || guest.rsvpStatus === rsvp) &&
      (!lowered || [guest.name, guest.phone, guest.category].some((value) => value?.toLowerCase().includes(lowered))),
  );
}

/**
 * Search plus answer chips for one invitation's list. Every link and the form keep `baseParams` (for example the
 * invitation being managed), so filtering never silently switches which list is shown.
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
}: {
  basePath: string;
  baseParams?: Record<string, string>;
  counts: Record<RsvpFilter, number>;
  total: number;
  active: RsvpFilter | null;
  q: string;
  shown: number;
  en: boolean;
}) {
  const href = (rsvp: RsvpFilter | null) => {
    const params = new URLSearchParams(baseParams);
    if (rsvp) params.set('rsvp', rsvp);
    if (q) params.set('q', q);
    const query = params.toString();
    return query ? `${basePath}?${query}` : basePath;
  };
  const chips = [
    { value: null, label: en ? 'All' : 'Semua', n: total },
    ...RSVP_FILTERS.map((value) => ({ value, label: rsvpStatusLabel(value, en ? 'en' : 'id'), n: counts[value] })),
  ];

  return (
    <div className="flex flex-col gap-3">
      <form method="get" action={basePath} role="search" className="flex gap-2">
        {Object.entries(baseParams).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        {active && <input type="hidden" name="rsvp" value={active} />}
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
      {(active || q) && (
        <p className="text-xs text-slate-500">{en ? `Showing ${shown} of ${total} guests` : `Menampilkan ${shown} dari ${total} tamu`}</p>
      )}
    </div>
  );
}
