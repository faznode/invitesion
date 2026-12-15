import Link from 'next/link';
import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, ChevronLeft, Info, TriangleAlert } from 'lucide-react';

export type DashboardTone = 'neutral' | 'yes' | 'maybe' | 'no' | 'accent';

const BADGE_TONE: Record<DashboardTone, string> = {
  neutral: 'border-border bg-muted text-muted-foreground',
  yes: 'border-yes/25 bg-mint/55 text-yes',
  maybe: 'border-maybe/30 bg-butter/65 text-maybe',
  no: 'border-no/25 bg-blush/60 text-no',
  accent: 'border-janur/40 bg-butter text-foreground',
};

const NOTICE_TONE: Record<Exclude<DashboardTone, 'accent'>, string> = {
  neutral: 'border-border bg-muted/60 text-foreground',
  yes: 'border-yes/25 bg-mint/45 text-yes',
  maybe: 'border-maybe/30 bg-butter/55 text-maybe',
  no: 'border-destructive/30 bg-blush/50 text-destructive',
};

const NOTICE_ICON = {
  neutral: Info,
  yes: CheckCircle2,
  maybe: TriangleAlert,
  no: AlertCircle,
} as const;

/**
 * Plain, flat page header for signed-in workspace screens: one back link when nested, an optional mono slug chip,
 * a clear sentence-case `h1` (20-24px), short context copy, and right-aligned actions.
 */
export function DashboardPageHeader({
  title,
  description,
  backHref,
  backLabel,
  slug,
  badge,
  actions,
}: {
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  slug?: string;
  badge?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4">
      {backHref && backLabel && (
        <Link
          href={backHref}
          className="group inline-flex min-h-11 w-fit items-center gap-1.5 rounded-lg pr-2 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
        >
          <ChevronLeft
            className="h-4 w-4 shrink-0 transition-transform duration-150 ease-[var(--ease-out-soft)] group-hover:-translate-x-0.5 motion-reduce:transition-none motion-reduce:transform-none"
            aria-hidden="true"
          />
          {backLabel}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-1.5">
          {(slug || badge) && (
            <div className="flex flex-wrap items-center gap-2">
              {slug && (
                <span className="inline-flex items-center rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs font-medium text-muted-foreground">
                  /{slug}
                </span>
              )}
              {badge}
            </div>
          )}
          <h1 className="min-w-0 text-xl font-semibold tracking-tight text-foreground text-balance [overflow-wrap:break-word] sm:text-2xl">
            {title}
          </h1>
          {description && (
            <p className="max-w-3xl text-sm leading-6 text-muted-foreground text-pretty">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

/**
 * Flat workspace surface separated by a 1px `--border` hairline (never combined with a drop shadow).
 */
export function DashboardSurface({
  children,
  className = '',
  as = 'div',
  id,
  'aria-labelledby': ariaLabelledBy,
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'article';
  id?: string;
  'aria-labelledby'?: string;
}) {
  const Tag = as;
  return (
    <Tag
      id={id}
      aria-labelledby={ariaLabelledBy}
      className={`rounded-xl border border-border bg-card ${className}`}
    >
      {children}
    </Tag>
  );
}

export type DashboardMetricItem = {
  label: string;
  value: string | number | null | undefined;
  note?: string;
};

/**
 * Typographic KPI strip: one flat container divided by 1px `--border` hairlines, tabular numbers, zero prints as `0`,
 * and missing values render as a muted dash (`—`).
 */
export function DashboardMetricStrip({
  items,
  columnsClassName,
}: {
  items: readonly DashboardMetricItem[];
  columnsClassName?: string;
}) {
  const grid =
    columnsClassName ??
    (items.length === 2
      ? 'grid-cols-2'
      : items.length === 3
        ? 'grid-cols-1 sm:grid-cols-3'
        : items.length === 4
          ? 'grid-cols-2 lg:grid-cols-4'
          : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6');

  return (
    <dl className={`grid gap-px overflow-hidden rounded-xl border border-border bg-border ${grid}`}>
      {items.map((item) => {
        const missing = item.value === null || item.value === undefined || item.value === '';
        return (
          <div key={item.label} className="min-w-0 bg-card p-4">
            <dt className="text-xs font-medium text-muted-foreground">{item.label}</dt>
            <dd
              className={`mt-1.5 tabular-nums ${
                missing ? 'text-base font-medium text-muted-foreground' : 'text-xl font-semibold text-foreground'
              }`}
            >
              {missing ? '—' : item.value}
            </dd>
            {item.note && <dd className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.note}</dd>}
          </div>
        );
      })}
    </dl>
  );
}

/**
 * Semantic status pill pairing a clear word with an AA-safe token wash. Never uses colour alone or decorative dots.
 */
export function DashboardStatusBadge({
  tone = 'neutral',
  children,
  className = '',
}: {
  tone?: DashboardTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5 ${BADGE_TONE[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/**
 * Inline status or alert banner wired to semantic roles and live regions.
 */
export function DashboardNotice({
  tone = 'neutral',
  role,
  children,
  action,
  className = '',
}: {
  tone?: Exclude<DashboardTone, 'accent'>;
  role?: 'status' | 'alert';
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const Icon = NOTICE_ICON[tone];
  const resolvedRole = role ?? (tone === 'no' ? 'alert' : 'status');
  return (
    <div
      role={resolvedRole}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-3 text-sm leading-5 ${NOTICE_TONE[tone]} ${className}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/**
 * Quiet empty state: one plain sentence naming what belongs here and one keyboard-reachable primary action.
 */
export function DashboardEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-border bg-muted/40 p-6">
      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        {description && <p className="max-w-xl text-sm leading-6 text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
