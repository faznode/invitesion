import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** Plain page header for admin console screens: visible back path, plain noun h1, optional summary and single primary action. */
export function ConsolePageHeader({
  title,
  description,
  backHref,
  backLabel = 'Back',
  action,
}: {
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {backHref && (
          <Link
            href={backHref}
            className={`mb-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 -ml-2 text-sm font-medium text-muted-foreground transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-card hover:text-foreground active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
        )}
        <h1 className="min-w-0 text-xl font-semibold tracking-tight text-foreground [overflow-wrap:break-word] sm:text-2xl">
          {title}
        </h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export type ConsoleKpiItem = {
  label: string;
  /** Pass `null` or `undefined` for missing/N/A data so it prints as a muted dash instead of a fake zero. */
  value: string | number | null | undefined;
  detail?: string;
  href?: string;
};

const KPI_COLUMNS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

/**
 * Single flat container split by 1px hairline dividers: KPIs are type, not tinted tiles or icon cards.
 */
export function ConsoleKpiStrip({ items, label }: { items: ReadonlyArray<ConsoleKpiItem>; label?: string }) {
  const columns = KPI_COLUMNS[items.length] ?? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
  const grid = (
    <div className={`grid gap-px overflow-hidden rounded-xl border border-border bg-border ${columns}`}>
      {items.map((item) => {
        const missing = item.value === null || item.value === undefined || item.value === '';
        const body = (
          <>
            <span className="text-xs font-medium text-muted-foreground">{item.label}</span>
            {missing ? (
              <span className="mt-1.5 text-lg font-medium text-muted-foreground" aria-label="Not available">
                —
              </span>
            ) : (
              <span className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                {item.value}
              </span>
            )}
            {item.detail && <span className="mt-1 text-xs text-muted-foreground">{item.detail}</span>}
          </>
        );

        if (item.href) {
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex min-h-11 flex-col justify-between bg-card p-4 transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted motion-reduce:transition-none sm:p-5 ${focusRing} focus-visible:-outline-offset-2`}
            >
              {body}
            </Link>
          );
        }

        return (
          <div key={item.label} className="flex flex-col justify-between bg-card p-4 sm:p-5">
            {body}
          </div>
        );
      })}
    </div>
  );

  return label ? (
    <section aria-label={label}>{grid}</section>
  ) : (
    grid
  );
}

export type ConsoleStatusTone = 'positive' | 'caution' | 'negative' | 'info' | 'neutral';

const STATUS_TONE: Record<ConsoleStatusTone, string> = {
  positive: 'bg-mint text-yes',
  caution: 'bg-butter text-maybe',
  negative: 'bg-blush text-no',
  info: 'bg-sky text-foreground',
  neutral: 'bg-muted text-muted-foreground',
};

/** Status pill using semantic tokens only; always carries an explicit text label, never colour alone. */
export function ConsoleStatusBadge({ tone = 'neutral', children }: { tone?: ConsoleStatusTone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_TONE[tone]}`}>
      {children}
    </span>
  );
}

/** Flat hairline-bordered section card for admin console tables and lists. */
export function ConsoleSectionCard({
  title,
  count,
  subtitle,
  action,
  children,
}: {
  title?: string;
  count?: string | number;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
          <div className="min-w-0">
            {title && (
              <h2 className="text-sm font-semibold text-foreground">
                {title}
                {count !== undefined && (
                  <span className="ml-2 text-xs font-normal tabular-nums text-muted-foreground">{count}</span>
                )}
              </h2>
            )}
            {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/** Empty list state: one plain sentence and at most one clear action. */
export function ConsoleEmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center">
      <p className="max-w-md text-sm text-muted-foreground">{message}</p>
      {action}
    </div>
  );
}
