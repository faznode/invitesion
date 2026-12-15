'use client';

import { useState } from 'react';
import { Search, X } from 'lucide-react';

/** Narrows the server-rendered guest rows by name in place; without JavaScript every row stays visible. */
export function GuestFilter() {
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState<number | null>(null);

  function filter(value: string) {
    setQuery(value);
    const needle = value.trim().toLowerCase();
    let count = 0;
    document.querySelectorAll<HTMLElement>('[data-guest-row]').forEach((row) => {
      const match = !needle || (row.dataset.name ?? '').includes(needle);
      row.hidden = !match;
      if (match) count++;
    });
    setShown(needle ? count : null);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative">
        <label htmlFor="host-logs-guest-search" className="sr-only">
          Search by guest name
        </label>
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          id="host-logs-guest-search"
          type="search"
          value={query}
          onChange={(event) => filter(event.target.value)}
          placeholder="Search by guest name"
          className="h-11 w-full rounded-lg border border-input bg-card pl-10 pr-12 text-sm text-foreground placeholder:text-muted-foreground transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => filter('')}
            aria-label="Clear guest search"
            className="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-[color,transform] duration-150 hover:text-foreground active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <p role="status" className="min-h-4 text-xs text-muted-foreground tabular-nums">
        {shown === null ? '' : `${shown} ${shown === 1 ? 'guest matches' : 'guests match'}`}
      </p>
    </div>
  );
}
