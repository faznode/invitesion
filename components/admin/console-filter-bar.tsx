import Link from 'next/link';

export type ConsoleFilterChip = { value: string | null; label: string; count: number };

/** Past this many options a row of chips becomes a wall; a labelled select keeps the list one line tall. */
const MAX_CHIPS = 8;

export function readConsoleQuery(value: unknown): string {
  return typeof value === 'string' ? value.trim().slice(0, 64) : '';
}

/** ILIKE pattern for a typed search: the admin's own `%` and `_` match literally instead of acting as wildcards. */
export function likePattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

/**
 * Status chips plus a GET search, shared by the console lists. Links are query-only (`?status=…&q=…`) so they keep
 * working under the private `/admin/[entry]` path without the page having to know it.
 */
export function ConsoleFilterBar({
  label,
  chips,
  active,
  q,
  param = 'status',
  searchId,
  searchLabel,
  searchPlaceholder,
  submitLabel = 'Search',
}: {
  label: string;
  chips: ConsoleFilterChip[];
  active: string | null;
  q: string;
  param?: string;
  searchId: string;
  searchLabel: string;
  searchPlaceholder: string;
  submitLabel?: string;
}) {
  const compact = chips.length > MAX_CHIPS;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {!compact && (
        <nav aria-label={label} className="flex flex-wrap gap-2">
          {chips.map((chip) => {
            const isActive = chip.value === active;
            const params = new URLSearchParams();
            if (chip.value) params.set(param, chip.value);
            if (q) params.set('q', q);
            const query = params.toString();
            return (
              <Link
                key={chip.label}
                href={query ? `?${query}` : '?'}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ring-1 transition ${
                  isActive ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                {chip.label}
                <span className={`tabular-nums ${isActive ? 'text-white/80' : 'text-slate-500'}`}>{chip.count}</span>
              </Link>
            );
          })}
        </nav>
      )}
      <form method="get" role="search" className={`flex flex-col gap-2 sm:flex-row ${compact ? 'w-full' : ''}`}>
        {compact ? (
          <>
            <label htmlFor={`${searchId}-${param}`} className="sr-only">
              {label}
            </label>
            <select
              id={`${searchId}-${param}`}
              name={param}
              defaultValue={active ?? ''}
              className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm sm:w-72"
            >
              {chips.map((chip) => (
                <option key={chip.label} value={chip.value ?? ''}>
                  {chip.label} ({chip.count})
                </option>
              ))}
            </select>
          </>
        ) : (
          active && <input type="hidden" name={param} value={active} />
        )}
        <div className="flex flex-1 gap-2">
          <label htmlFor={searchId} className="sr-only">
            {searchLabel}
          </label>
          <input
            id={searchId}
            name="q"
            type="search"
            defaultValue={q}
            placeholder={searchPlaceholder}
            maxLength={64}
            className={`min-h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm ${compact ? 'sm:max-w-sm' : 'sm:w-64'}`}
          />
          <button
            type="submit"
            className="min-h-9 shrink-0 rounded-lg bg-brand-600 px-3 text-xs font-semibold text-white transition hover:bg-brand-700"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
