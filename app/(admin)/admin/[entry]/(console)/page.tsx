import { and, desc, eq, gte, lt, sql } from 'drizzle-orm';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  ExternalLink,
  FilePen,
  FileText,
  ShoppingCart,
  Users,
  WalletCards,
} from 'lucide-react';
import { assertAuthorizedAdmin, assertPrivateAdminEntry } from '@/lib/auth/admin-access';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { invitations, orders, users } from '@/lib/db/schema';

const money = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const num = (v: unknown) => Number(v || 0).toLocaleString('en-GB');
const shortDate = (date: Date) => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' });
const DAY = 86_400_000;
/** The platform runs on Indonesian time; the server clock does not. */
const TIME_ZONE = 'Asia/Jakarta';

/**
 * Invitation-status chart palette. Mirrors --color-brand-* / Tailwind values.
 *
 * Literals are unavoidable here because `conic-gradient` is built as a style
 * string, but the donut and its legend must not each carry their own copy.
 */
const STATUS_COLOR = {
  published: '#f22d70', // brand-500
  draft: '#a78bfa', // violet-400
  expired: '#cbd5e1', // slate-300
  empty: '#e2e8f0', // slate-200
} as const;

/**
 * Change against the previous 30 days. Returns null when that period has no
 * baseline — an operator is better served by "no comparison yet" than by a
 * fabricated growth figure.
 */
type Trend = { label: string; positive: boolean } | null;
function trend(current: number, previous: number): Trend {
  if (previous === 0) return null;
  const change = ((current - previous) / previous) * 100;
  return { label: `${Math.abs(change).toFixed(0)}%`, positive: change >= 0 };
}

function greeting(hour: number) {
  if (hour < 11) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const cardLink =
  'group flex flex-col gap-3 rounded-xl border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 motion-reduce:transition-none motion-reduce:hover:translate-y-0';

function TrendChip({ change }: { change: Trend }) {
  if (!change) return null;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${change.positive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}
    >
      {change.positive ? <ArrowUpRight className="h-3 w-3" aria-hidden="true" /> : <ArrowDownRight className="h-3 w-3" aria-hidden="true" />}
      <span className="sr-only">{change.positive ? 'Up' : 'Down'}</span>
      {change.label}
    </span>
  );
}

function Kpi({ href, title, value, total, change, icon: Icon, tone }: { href: string; title: string; value: string; total: string; change: Trend; icon: typeof Users; tone: string }) {
  return (
    <Link href={href} className={cardLink}>
      <span className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{title}</span>
        <span className={`rounded-lg p-2 ${tone}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </span>
      <span className="flex items-end justify-between gap-2">
        <span className="text-2xl font-semibold tracking-tight text-slate-900">{value}</span>
        <TrendChip change={change} />
      </span>
      <span className="text-[11px] text-muted-foreground">
        {change ? 'vs the 30 days before' : 'Nothing to compare with yet'} · {total}
      </span>
    </Link>
  );
}

function Attention({ href, count, label, hint, icon: Icon, tone }: { href: string; count: number; label: string; hint: string; icon: typeof Users; tone: string }) {
  return (
    <li>
      <Link href={href} className={`${cardLink} h-full flex-row items-center`}>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm font-semibold text-slate-900">
            {num(count)} {label}
          </span>
          <span className="truncate text-xs text-muted-foreground">{hint}</span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-700" aria-hidden="true" />
      </Link>
    </li>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="py-9 text-center text-xs text-muted-foreground">{text}</div>;
}

export default async function AdminOverviewPage({ params }: { params: Promise<{ entry: string }> }) {
  const user = assertAuthorizedAdmin(await getUser());
  // W1.6: the links carry the private entry, checked here before it is rendered back, as the templates pages do.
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
    db.select({ id: users.id, name: users.name, email: users.email, createdAt: users.createdAt }).from(users).where(eq(users.role, 'CUSTOMER')).orderBy(desc(users.createdAt)).limit(6),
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
    db.select({ bucket: sql<string>`to_char(date_trunc('month', ${orders.createdAt}), 'YYYY-MM')`, value: sql<number>`coalesce(sum(${orders.amount}),0)` })
      .from(orders).where(and(eq(orders.status, 'PAID'), gte(orders.createdAt, seriesStart)))
      .groupBy(sql`date_trunc('month', ${orders.createdAt})`).orderBy(sql`date_trunc('month', ${orders.createdAt})`),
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
  const donut = totalInvites
    ? `conic-gradient(${STATUS_COLOR.published} 0 ${publishedShare}%, ${STATUS_COLOR.draft} ${publishedShare}% ${publishedShare + draftShare}%, ${STATUS_COLOR.expired} ${publishedShare + draftShare}% 100%)`
    : STATUS_COLOR.empty;
  const pct = (value: number) => (totalInvites ? `${value.toFixed(0)}%` : '—');

  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: TIME_ZONE }).format(now)) % 24;
  const today = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TIME_ZONE });
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';

  return (
    <section className="min-h-screen bg-slate-50/70 p-4 lg:p-6">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-5">
        <header className="flex flex-col gap-1">
          <p className="text-xs font-medium text-muted-foreground">{today}</p>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 text-balance">
            {greeting(hour)}, {firstName}
          </h1>
          <p className="text-sm text-muted-foreground">Here’s the last 30 days, and what could use a look.</p>
        </header>

        <section aria-labelledby="attention-title">
          <h2 id="attention-title" className="sr-only">
            Needs a look
          </h2>
          <ul className="grid gap-3 md:grid-cols-2">
            <Attention
              href={`${base}/orders`}
              count={pending}
              label={pending === 1 ? 'order waiting' : 'orders waiting'}
              hint={pending ? 'Check the payment, then confirm' : 'All caught up'}
              icon={pending ? Clock3 : CheckCircle2}
              tone={pending ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}
            />
            <Attention
              href={`${base}/invitations`}
              count={statusCount('DRAFT')}
              label={statusCount('DRAFT') === 1 ? 'draft not live yet' : 'drafts not live yet'}
              hint="Hosts who might need a nudge"
              icon={FilePen}
              tone="bg-violet-50 text-violet-700"
            />
          </ul>
        </section>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi href={`${base}/orders`} title="Revenue" value={money.format(count(revThis))} total={`${money.format(rev)} all time`} change={trend(count(revThis), count(revPrev))} icon={WalletCards} tone="bg-emerald-50 text-emerald-600" />
          <Kpi href={`${base}/customers`} title="New customers" value={num(count(customersThis))} total={`${num(count(customers))} in total`} change={trend(count(customersThis), count(customersPrev))} icon={Users} tone="bg-sky-50 text-sky-600" />
          <Kpi href={`${base}/invitations`} title="Invitations started" value={num(count(invitesThis))} total={`${num(totalInvites)} in total`} change={trend(count(invitesThis), count(invitesPrev))} icon={FileText} tone="bg-violet-50 text-violet-600" />
          <Kpi href={`${base}/orders`} title="Paid orders" value={num(count(paidThis))} total={`${num(count(paid))} in total`} change={trend(count(paidThis), count(paidPrev))} icon={ShoppingCart} tone="bg-amber-50 text-amber-600" />
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
          <div className="rounded-xl border bg-white shadow-sm">
            <div className="flex items-start justify-between gap-3 border-b px-5 py-4">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold">Revenue by month</h2>
                <p className="mt-1 text-[11px] text-muted-foreground">Paid orders over the last 12 months</p>
              </div>
              <Link href={`${base}/orders`} className="text-xs font-medium text-brand-600 hover:underline">
                See orders
              </Link>
            </div>
            <div className="p-5">
              <p className="text-2xl font-semibold">{money.format(rev)}</p>
              {peak > 0 ? (
                <>
                  <div
                    role="img"
                    aria-label={`Revenue by month. Best month: ${best.label}, ${money.format(best.total)}.`}
                    className="mt-5 flex h-44 items-end gap-2 border-b border-l px-3 pt-4"
                  >
                    {months.map((m, i) => (
                      <div key={m.key} className="group relative flex h-full flex-1 items-end" title={`${m.label}: ${money.format(m.total)}`}>
                        <div
                          style={{ height: `${Math.max((m.total / peak) * 100, 2)}%` }}
                          className={`w-full rounded-t-sm ${i === months.length - 1 ? 'bg-brand-600' : 'bg-brand-100 group-hover:bg-brand-300'}`}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex justify-between pl-3 text-[10px] text-muted-foreground" aria-hidden="true">
                    {months.filter((_, i) => i % 2 === 0).map((m) => (
                      <span key={m.key}>{m.label}</span>
                    ))}
                  </div>
                </>
              ) : (
                <p className="mt-5 flex h-44 items-center justify-center rounded-md border border-dashed text-xs text-muted-foreground">No paid orders yet.</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border bg-white shadow-sm">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold">Invitations by status</h2>
                <p className="mt-1 text-[11px] text-muted-foreground">Everything on the platform right now</p>
              </div>
              <Link href={`${base}/invitations`} className="text-xs font-medium text-brand-600 hover:underline">
                See all
              </Link>
            </div>
            <div className="p-5">
              <div className="flex items-center justify-center py-3">
                <div className="flex h-36 w-36 items-center justify-center rounded-full" style={{ background: donut }}>
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white text-center">
                    <span>
                      <strong className="block text-xl">{num(totalInvites)}</strong>
                      <small className="text-[10px] text-muted-foreground">total</small>
                    </span>
                  </div>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px]">
                {[
                  { label: 'Live', color: STATUS_COLOR.published, value: pct(publishedShare) },
                  { label: 'Draft', color: STATUS_COLOR.draft, value: pct(draftShare) },
                  { label: 'Ended', color: STATUS_COLOR.expired, value: pct(share('EXPIRED')) },
                ].map((item) => (
                  <div key={item.label} className="flex flex-col items-center gap-1">
                    <span className="block h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} aria-hidden="true" />
                    <dt className="font-semibold">{item.label}</dt>
                    <dd className="text-muted-foreground">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
          <div className="rounded-xl border bg-white shadow-sm">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold">Latest invitations</h2>
                <p className="mt-1 text-[11px] text-muted-foreground">Live ones open the guest page in a new tab</p>
              </div>
              <Link href={`${base}/invitations`} className="text-xs font-medium text-brand-600 hover:underline">
                See all
              </Link>
            </div>
            <ul className="divide-y">
              {recentInvites.map((row) => {
                const live = row.status === 'PUBLISHED';
                const body = (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900">/{row.slug}</span>
                      <span className="mt-0.5 block text-xs capitalize text-muted-foreground">
                        {row.eventType} · {shortDate(row.createdAt)}
                      </span>
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${live ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}
                    >
                      {live ? <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> : <Clock3 className="h-3 w-3" aria-hidden="true" />}
                      {live ? 'Live' : row.status === 'DRAFT' ? 'Draft' : 'Ended'}
                    </span>
                    {live ? <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-slate-700" aria-hidden="true" /> : <span className="w-3.5 shrink-0" aria-hidden="true" />}
                  </>
                );
                return (
                  <li key={row.id}>
                    {live ? (
                      <a
                        href={`/i/${row.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center gap-3 px-5 py-3 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600"
                      >
                        {body}
                        <span className="sr-only">(opens the live invitation in a new tab)</span>
                      </a>
                    ) : (
                      <Link
                        href={`${base}/invitations?q=${encodeURIComponent(row.slug)}`}
                        className="group flex items-center gap-3 px-5 py-3 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600"
                      >
                        {body}
                      </Link>
                    )}
                  </li>
                );
              })}
              {!recentInvites.length && <Empty text="No invitations yet." />}
            </ul>
          </div>

          <div className="rounded-xl border bg-white shadow-sm">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold">Newest customers</h2>
                <p className="mt-1 text-[11px] text-muted-foreground">Most recent sign-ups first; open one for their invitations and orders</p>
              </div>
              <Link href={`${base}/customers`} className="text-xs font-medium text-brand-600 hover:underline">
                See all
              </Link>
            </div>
            <ul className="divide-y">
              {recentUsers.map((row) => (
                <li key={row.id}>
                  <Link
                    href={`${base}/customers/${row.id}`}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700" aria-hidden="true">
                      {(row.name || row.email).slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-medium">{row.name || 'No name yet'}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">{row.email}</span>
                    </span>
                    <span className="ml-auto shrink-0 text-[10px] text-muted-foreground">{shortDate(row.createdAt)}</span>
                  </Link>
                </li>
              ))}
              {!recentUsers.length && <Empty text="No customers yet." />}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
export const dynamic = 'force-dynamic';
