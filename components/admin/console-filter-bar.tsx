import Link from 'next/link';
import { Search } from 'lucide-react';

export type ConsoleFilterChip = { value: string | null; label: string; count: number };

/** Past this many options a row of chips becomes a wall; a labelled select keeps the list one line tall. */
const MAX_CHIPS = 8;

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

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
                className={`group inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-soft)] active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing} ${
                  isActive
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-foreground hover:border-foreground/25 hover:bg-muted'
                }`}
              >
                <span>{chip.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-xs font-medium tabular-nums transition-[background-color,color] duration-150 motion-reduce:transition-none ${
                    isActive
                      ? 'bg-primary-foreground/15 text-primary-foreground'
                      : 'bg-muted text-muted-foreground group-hover:bg-card'
                  }`}
                >
                  {chip.count}
                </span>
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
              className={`min-h-11 rounded-lg border border-input bg-card px-3 text-sm text-foreground transition-[border-color,background-color] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/30 motion-reduce:transition-none sm:w-72 ${focusRing}`}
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
        <div className="flex min-w-0 flex-1 gap-2">
          <label htmlFor={searchId} className="sr-only">
            {searchLabel}
          </label>
          <div className={`relative min-w-0 flex-1 ${compact ? 'sm:max-w-sm' : 'sm:w-64'}`}>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id={searchId}
              name="q"
              type="search"
              defaultValue={q}
              placeholder={searchPlaceholder}
              maxLength={64}
              className={`min-h-11 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground transition-[border-color,background-color] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/30 motion-reduce:transition-none ${focusRing}`}
            />
          </div>
          <button
            type="submit"
            className={`inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[opacity,transform] duration-150 ease-[var(--ease-out-soft)] hover:opacity-90 active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`}
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
