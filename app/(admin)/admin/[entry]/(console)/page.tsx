import { and, desc, eq, gte, lt, sql } from 'drizzle-orm';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  ExternalLink,
  FilePen,
} from 'lucide-react';
import {
  ConsoleEmptyState,
  ConsoleKpiStrip,
  ConsolePageHeader,
  ConsoleSectionCard,
  ConsoleStatusBadge,
  type ConsoleKpiItem,
} from '@/components/admin/console-primitives';
import { assertAuthorizedAdmin, assertPrivateAdminEntry } from '@/lib/auth/admin-access';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { invitations, orders, users } from '@/lib/db/schema';

const money = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const num = (v: unknown) => Number(v || 0).toLocaleString('en-GB');
const shortDate = (date: Date) =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' });
const DAY = 86_400_000;
/** The platform runs on Indonesian time; the server clock does not. */
const TIME_ZONE = 'Asia/Jakarta';

/**
 * Invitation-status chart palette sourced from semantic platform tokens in globals.css
 * so both the donut gradient and legend read from the same variables.
 */
const STATUS_COLOR = {
  published: 'var(--yes)',
  draft: 'var(--janur)',
  expired: 'var(--mist-2)',
  empty: 'var(--line)',
} as const;

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const focusInset = 'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring';
const sectionLinkClass = `inline-flex min-h-11 items-center rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted hover:text-foreground active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`;

/**
 * Change against the previous 30 days. Returns null when that period has no
 * baseline so we never show a fabricated growth figure.
 */
type Trend = { label: string; positive: boolean } | null;
function trend(current: number, previous: number): Trend {
  if (previous === 0) return null;
  const change = ((current - previous) / previous) * 100;
  return { label: `${Math.abs(change).toFixed(0)}%`, positive: change >= 0 };
}

function formatTrendDetail(change: Trend, totalLabel: string): string {
  if (!change) return `No prior baseline, ${totalLabel}`;
  const direction = change.positive ? 'Up' : 'Down';
  return `${direction} ${change.label} vs prior 30 days, ${totalLabel}`;
}

function AttentionItem({
  href,
  count,
  label,
  hint,
  statusLabel,
  statusTone,
  icon: Icon,
}: {
  href: string;
  count: number;
  label: string;
  hint: string;
  statusLabel: string;
  statusTone: 'positive' | 'caution' | 'neutral';
  icon: typeof Clock3;
}) {
  return (
    <li>
      <Link
        href={href}
        className={`group flex h-full min-h-11 items-center gap-3.5 rounded-xl border border-border bg-card p-4 transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/25 hover:bg-muted/60 active:scale-[0.99] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`}
      >
        <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-foreground tabular-nums">
              {num(count)} {label}
            </span>
            <ConsoleStatusBadge tone={statusTone}>{statusLabel}</ConsoleStatusBadge>
          </span>
          <span className="text-xs text-muted-foreground">{hint}</span>
        </span>
        <ArrowRight
          className="h-4 w-4 shrink-0 text-muted-foreground transition-[transform,color] duration-150 ease-[var(--ease-out-soft)] group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none motion-reduce:transform-none"
          aria-hidden="true"
        />
      </Link>
    </li>
  );
}

export default async function AdminOverviewPage({ params }: { params: Promise<{ entry: string }> }) {
  assertAuthorizedAdmin(await getUser());
  // W1.6: links carry the private entry, checked here before rendering back.
  const { entry } = await params;
  assertPrivateAdminEntry(entry);
  const base = `/admin/${entry}`;
  const now = new Date();
  const windowStart = new Date(now.getTime() - 30 * DAY);
  const prevWindowStart = new Date(now.getTime() - 60 * DAY);
  const seriesStart = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  const count = (value: { value: number }[] | undefined) => Number(value?.[0]?.value ?? 0);

  const [
    customers, invites, paid, revenue, recentUsers, recentInvites, pendingOrders,
    customersThis, customersPrev, invitesThis, invitesPrev, paidThis, paidPrev, revThis, revPrev,
    statusRows, revenueSeries,
  ] = await Promise.all([
    db.select({ value: sql<number>`count(*)` }).from(users).where(eq(users.role, 'CUSTOMER')),
    db.select({ value: sql<number>`count(*)` }).from(invitations),
    db.select({ value: sql<number>`count(*)` }).from(orders).where(eq(orders.status, 'PAID')),
    db.select({ value: sql<number>`coalesce(sum(${orders.amount}),0)` }).from(orders).where(eq(orders.status, 'PAID')),
    db
      .select({ id: users.id, name: users.name, email: users.email, createdAt: users.createdAt })
      .from(users)
      .where(eq(users.role, 'CUSTOMER'))
      .orderBy(desc(users.createdAt))
      .limit(6),
    db.select().from(invitations).orderBy(desc(invitations.createdAt)).limit(6),
    db.select({ value: sql<number>`count(*)` }).from(orders).where(eq(orders.status, 'PENDING')),
    db.select({ value: sql<number>`count(*)` }).from(users).where(and(eq(users.role, 'CUSTOMER'), gte(users.createdAt, windowStart))),
    db.select({ value: sql<number>`count(*)` }).from(users).where(and(eq(users.role, 'CUSTOMER'), gte(users.createdAt, prevWindowStart), lt(users.createdAt, windowStart))),
    db.select({ value: sql<number>`count(*)` }).from(invitations).where(gte(invitations.createdAt, windowStart)),
    db.select({ value: sql<number>`count(*)` }).from(invitations).where(and(gte(invitations.createdAt, prevWindowStart), lt(invitations.createdAt, windowStart))),
    db.select({ value: sql<number>`count(*)` }).from(orders).where(and(eq(orders.status, 'PAID'), gte(orders.createdAt, windowStart))),
    db.select({ value: sql<number>`count(*)` }).from(orders).where(and(eq(orders.status, 'PAID'), gte(orders.createdAt, prevWindowStart), lt(orders.createdAt, windowStart))),
    db.select({ value: sql<number>`coalesce(sum(${orders.amount}),0)` }).from(orders).where(and(eq(orders.status, 'PAID'), gte(orders.createdAt, windowStart))),
    db.select({ value: sql<number>`coalesce(sum(${orders.amount}),0)` }).from(orders).where(and(eq(orders.status, 'PAID'), gte(orders.createdAt, prevWindowStart), lt(orders.createdAt, windowStart))),
    db.select({ status: invitations.status, value: sql<number>`count(*)` }).from(invitations).groupBy(invitations.status),
    db
      .select({
        bucket: sql<string>`to_char(date_trunc('month', ${orders.createdAt}), 'YYYY-MM')`,
        value: sql<number>`coalesce(sum(${orders.amount}),0)`,
      })
      .from(orders)
      .where(and(eq(orders.status, 'PAID'), gte(orders.createdAt, seriesStart)))
      .groupBy(sql`date_trunc('month', ${orders.createdAt})`)
      .orderBy(sql`date_trunc('month', ${orders.createdAt})`),
  ]);

  const rev = Number(revenue[0]?.value || 0);
  const pending = count(pendingOrders);

  // Twelve fixed monthly buckets so the chart keeps a stable x-axis even when
  // a month has no paid orders at all.
  const byMonth = new Map(revenueSeries.map((row) => [row.bucket, Number(row.value)]));
  const months = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    return { key, label: date.toLocaleDateString('en-GB', { month: 'short' }), total: byMonth.get(key) ?? 0 };
  });
  const peak = Math.max(...months.map((m) => m.total), 0);
  const best = months.reduce((top, month) => (month.total > top.total ? month : top), months[0]);

  const totalInvites = count(invites);
  const statusCount = (status: string) => Number(statusRows.find((row) => row.status === status)?.value ?? 0);
  const share = (status: string) => (totalInvites ? (statusCount(status) / totalInvites) * 100 : 0);
  const publishedShare = share('PUBLISHED');
  const draftShare = share('DRAFT');
  const expiredShare = share('EXPIRED');
  const donut = totalInvites
    ? `conic-gradient(${STATUS_COLOR.published} 0 ${publishedShare}%, ${STATUS_COLOR.draft} ${publishedShare}% ${publishedShare + draftShare}%, ${STATUS_COLOR.expired} ${publishedShare + draftShare}% 100%)`
    : STATUS_COLOR.empty;
  const pct = (value: number) => (totalInvites ? `${value.toFixed(0)}%` : '—');
  const today = now.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: TIME_ZONE,
  });

  const kpiItems: ConsoleKpiItem[] = [
    {
      label: 'Revenue (30 days)',
      value: money.format(count(revThis)),
      detail: formatTrendDetail(trend(count(revThis), count(revPrev)), `${money.format(rev)} all time`),
      href: `${base}/orders`,
    },
    {
      label: 'New customers (30 days)',
      value: num(count(customersThis)),
      detail: formatTrendDetail(trend(count(customersThis), count(customersPrev)), `${num(count(customers))} total`),
      href: `${base}/customers`,
    },
    {
      label: 'Invitations started (30 days)',
      value: num(count(invitesThis)),
      detail: formatTrendDetail(trend(count(invitesThis), count(invitesPrev)), `${num(totalInvites)} total`),
      href: `${base}/invitations`,
    },
    {
      label: 'Paid orders (30 days)',
      value: num(count(paidThis)),
      detail: formatTrendDetail(trend(count(paidThis), count(paidPrev)), `${num(count(paid))} total`),
      href: `${base}/orders`,
    },
  ];

  const draftCount = statusCount('DRAFT');

  return (
    <section className="p-4 lg:p-6">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-5">
        <ConsolePageHeader
          title="Overview"
          description={`Last 30 days on the platform as of ${today} (WIB).`}
        />

        <section aria-labelledby="attention-title">
          <h2 id="attention-title" className="sr-only">
            Needs a look
          </h2>
          <ul className="grid gap-3 md:grid-cols-2">
            <AttentionItem
              href={`${base}/orders?status=PENDING`}
              count={pending}
              label={pending === 1 ? 'order waiting' : 'orders waiting'}
              hint={pending ? 'Check incoming transfers, then confirm paid or close' : 'All caught up on pending payments'}
              statusLabel={pending ? 'Needs review' : 'Clear'}
              statusTone={pending ? 'caution' : 'positive'}
              icon={pending ? Clock3 : CheckCircle2}
            />
            <AttentionItem
              href={`${base}/invitations?status=DRAFT`}
              count={draftCount}
              label={draftCount === 1 ? 'draft not live yet' : 'drafts not live yet'}
              hint={draftCount ? 'Unpublished invitations from hosts still setting up' : 'No unfinished drafts right now'}
              statusLabel={draftCount ? 'Draft' : 'Clear'}
              statusTone={draftCount ? 'neutral' : 'positive'}
              icon={FilePen}
            />
          </ul>
        </section>

        <ConsoleKpiStrip items={kpiItems} label="Last 30 days metrics" />

        <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
          <ConsoleSectionCard
            title="Revenue by month"
            subtitle="Paid orders over the last 12 months"
            action={
              <Link href={`${base}/orders`} className={sectionLinkClass}>
                See orders
              </Link>
            }
          >
            <div className="p-4 sm:p-5">
              <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">{money.format(rev)}</p>
              {peak > 0 ? (
                <>
                  <div
                    role="img"
                    aria-label={`Revenue by month. Best month: ${best.label}, ${money.format(best.total)}.`}
                    className="mt-5 flex h-44 items-end gap-2 border-b border-l border-border px-3 pt-4"
                  >
                    {months.map((m, i) => (
                      <div
                        key={m.key}
                        className="group relative flex h-full flex-1 items-end"
                        title={`${m.label}: ${money.format(m.total)}`}
                      >
                        <div
                          style={{ height: `${Math.max((m.total / peak) * 100, 2)}%` }}
                          className={`w-full rounded-t-sm transition-[background-color] duration-150 ease-[var(--ease-out-soft)] motion-reduce:transition-none ${
                            i === months.length - 1 ? 'bg-primary' : 'bg-mist-2 group-hover:bg-janur'
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex justify-between pl-3 text-xs text-muted-foreground tabular-nums" aria-hidden="true">
                    {months
                      .filter((_, i) => i % 2 === 0)
                      .map((m) => (
                        <span key={m.key}>{m.label}</span>
                      ))}
                  </div>
                </>
              ) : (
                <div className="mt-5">
                  <ConsoleEmptyState message="No paid orders yet. Monthly totals will appear here once payments clear." />
                </div>
              )}
            </div>
          </ConsoleSectionCard>

          <ConsoleSectionCard
            title="Invitations by status"
            subtitle="Everything on the platform right now"
            action={
              <Link href={`${base}/invitations`} className={sectionLinkClass}>
                See all
              </Link>
            }
          >
            <div className="p-4 sm:p-5">
              <div className="flex items-center justify-center py-3">
                <div className="flex h-36 w-36 items-center justify-center rounded-full" style={{ background: donut }}>
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-card text-center">
                    <span>
                      <strong className="block text-xl font-semibold text-foreground tabular-nums">
                        {num(totalInvites)}
                      </strong>
                      <small className="text-xs text-muted-foreground">total</small>
                    </span>
                  </div>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                {[
                  { label: 'Live', color: STATUS_COLOR.published, countValue: statusCount('PUBLISHED'), value: pct(publishedShare) },
                  { label: 'Draft', color: STATUS_COLOR.draft, countValue: draftCount, value: pct(draftShare) },
                  { label: 'Ended', color: STATUS_COLOR.expired, countValue: statusCount('EXPIRED'), value: pct(expiredShare) },
                ].map((item) => (
                  <div key={item.label} className="flex flex-col items-center gap-1 rounded-lg bg-muted/50 px-2 py-2">
                    <span className="flex items-center gap-1.5">
                      <span
                        className="block h-2.5 w-2.5 shrink-0 rounded-full border border-border"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <dt className="font-semibold text-foreground">{item.label}</dt>
                    </span>
                    <dd className="text-muted-foreground tabular-nums">
                      {num(item.countValue)} ({item.value})
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </ConsoleSectionCard>
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
          <ConsoleSectionCard
            title="Latest invitations"
            subtitle="Live ones open the guest page in a new tab"
            action={
              <Link href={`${base}/invitations`} className={sectionLinkClass}>
                See all
              </Link>
            }
          >
            {recentInvites.length > 0 ? (
              <ul className="divide-y divide-border">
                {recentInvites.map((row) => {
                  const live = row.status === 'PUBLISHED';
                  const statusTone = live ? 'positive' : row.status === 'DRAFT' ? 'caution' : 'neutral';
                  const statusLabel = live ? 'Live' : row.status === 'DRAFT' ? 'Draft' : 'Ended';
                  const body = (
                    <>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground" dir="auto">
                          /{row.slug}
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                          <span className="capitalize">{row.eventType}</span>
                          <span className="tabular-nums">{shortDate(row.createdAt)}</span>
                        </span>
                      </span>
                      <ConsoleStatusBadge tone={statusTone}>{statusLabel}</ConsoleStatusBadge>
                      {live ? (
                        <ExternalLink
                          className="h-4 w-4 shrink-0 text-muted-foreground transition-[color] duration-150 ease-[var(--ease-out-soft)] group-hover:text-foreground motion-reduce:transition-none"
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="w-4 shrink-0" aria-hidden="true" />
                      )}
                    </>
                  );
                  return (
                    <li key={row.id}>
                      {live ? (
                        <a
                          href={`/i/${row.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`group flex min-h-11 items-center gap-3 px-4 py-3 transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/60 motion-reduce:transition-none sm:px-5 ${focusInset}`}
                        >
                          {body}
                          <span className="sr-only">(opens the live invitation in a new tab)</span>
                        </a>
                      ) : (
                        <Link
                          href={`${base}/invitations?q=${encodeURIComponent(row.slug)}`}
                          className={`group flex min-h-11 items-center gap-3 px-4 py-3 transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/60 motion-reduce:transition-none sm:px-5 ${focusInset}`}
                        >
                          {body}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="p-4 sm:p-5">
                <ConsoleEmptyState message="No invitations yet. New customer drafts and live pages will show up here." />
              </div>
            )}
          </ConsoleSectionCard>

          <ConsoleSectionCard
            title="Newest customers"
            subtitle="Open a customer to inspect their invitations and orders"
            action={
              <Link href={`${base}/customers`} className={sectionLinkClass}>
                See all
              </Link>
            }
          >
            {recentUsers.length > 0 ? (
              <ul className="divide-y divide-border">
                {recentUsers.map((row) => (
                  <li key={row.id}>
                    <Link
                      href={`${base}/customers/${row.id}`}
                      className={`flex min-h-11 items-center gap-3 px-4 py-3 transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/60 motion-reduce:transition-none sm:px-5 ${focusInset}`}
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs font-semibold text-foreground"
                        aria-hidden="true"
                      >
                        {(row.name || row.email).slice(0, 1).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground" dir="auto">
                          {row.name || 'No name yet'}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground" dir="auto">
                          {row.email}
                        </span>
                      </span>
                      <span className="ml-auto shrink-0 text-xs text-muted-foreground tabular-nums">
                        {shortDate(row.createdAt)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-4 sm:p-5">
                <ConsoleEmptyState message="No customers yet. New sign-ups will appear here." />
              </div>
            )}
          </ConsoleSectionCard>
        </div>
      </div>
    </section>
  );
}

export const dynamic = 'force-dynamic';
