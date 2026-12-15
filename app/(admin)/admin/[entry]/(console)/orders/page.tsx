import { and, count, desc, eq, ilike } from 'drizzle-orm';
import { CheckCircle2, CreditCard, QrCode, XCircle } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ConsoleCopyButton } from '@/components/admin/console-copy-button';
import {
  ConsoleFilterBar,
  likePattern,
  readConsoleQuery,
  type ConsoleFilterChip,
} from '@/components/admin/console-filter-bar';
import {
  ConsoleEmptyState,
  ConsolePageHeader,
  ConsoleSectionCard,
  ConsoleStatusBadge,
  type ConsoleStatusTone,
} from '@/components/admin/console-primitives';
import { assertAuthorizedAdmin } from '@/lib/auth/admin-access';
import { db } from '@/lib/db/drizzle';
import { getUser } from '@/lib/db/queries';
import { orders } from '@/lib/db/schema';
import { formatMoney, isCurrency, money } from '@/lib/payment/money';
import { railStatus } from '@/lib/payment/registry';
import { closeOrderUnpaid, confirmOrderPaid } from './actions';

export const dynamic = 'force-dynamic';

type Search = {
  confirmed?: string;
  activated?: string;
  closed?: string;
  notice?: string;
  error?: string;
  status?: string;
  q?: string;
};

const ORDER_FILTERS = [
  { status: 'PENDING', label: 'Pending' },
  { status: 'PAID', label: 'Paid' },
  { status: 'FAILED', label: 'Failed' },
  { status: 'EXPIRED', label: 'Expired' },
] as const;

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const tactileButton =
  'transition-[background-color,border-color,color,opacity,transform] duration-150 ease-[var(--ease-out-soft)] active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none';

function orderStatusMeta(status: string): { label: string; tone: ConsoleStatusTone } {
  switch (status) {
    case 'PAID':
      return { label: 'Paid', tone: 'positive' };
    case 'PENDING':
      return { label: 'Pending', tone: 'caution' };
    case 'FAILED':
      return { label: 'Failed', tone: 'negative' };
    case 'EXPIRED':
      return { label: 'Expired', tone: 'neutral' };
    default:
      return { label: status, tone: 'neutral' };
  }
}

function railDisplay(rail: string): string {
  if (rail === 'qris') return 'QRIS';
  if (rail === 'stripe') return 'Stripe';
  return rail;
}

function OrderManualActions({ reference, awaitingManual }: { reference: string; awaitingManual: boolean }) {
  return (
    <>
      {awaitingManual ? (
        <div className="flex flex-wrap gap-2">
          <form action={confirmOrderPaid}>
            <input type="hidden" name="reference" value={reference} />
            <button
              type="submit"
              className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-yes px-3.5 text-xs font-semibold text-primary-foreground hover:opacity-90 ${tactileButton} ${focusRing}`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Mark as paid
            </button>
          </form>
          {/* G-053: an abandoned manual order would otherwise hold its coupon redemption for good. */}
          <form action={closeOrderUnpaid}>
            <input type="hidden" name="reference" value={reference} />
            <button
              type="submit"
              aria-label={`Close without payment: order ${reference}`}
              className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:border-foreground/25 hover:bg-muted ${tactileButton} ${focusRing}`}
            >
              <XCircle className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              Close without payment
            </button>
          </form>
        </div>
      ) : (
        <span className="text-xs text-muted-foreground" aria-label="No actions available">
          —
        </span>
      )}
    </>
  );
}

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Search> }) {
  assertAuthorizedAdmin(await getUser());
  const feedback = await searchParams;

  // Filters live in the URL (shareable, back-button friendly) and only narrow the query; both values are bound parameters.
  const statusFilter = ORDER_FILTERS.find((filter) => filter.status === feedback.status)?.status ?? null;
  const q = readConsoleQuery(feedback.q);
  const rows = await db
    .select()
    .from(orders)
    .where(and(statusFilter ? eq(orders.status, statusFilter) : undefined, q ? ilike(orders.reference, likePattern(q)) : undefined))
    .orderBy(desc(orders.createdAt));
  const counts = new Map(
    (await db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status)).map((row) => [
      String(row.status),
      row.n,
    ]),
  );
  const total = [...counts.values()].reduce((sum, n) => sum + n, 0);
  const chips: ConsoleFilterChip[] = [
    { value: null, label: 'All', count: total },
    ...ORDER_FILTERS.map((filter) => ({
      value: filter.status,
      label: filter.label,
      count: counts.get(filter.status) ?? 0,
    })),
  ];

  // Surfaced rather than assumed: an operator needs to know whether QRIS orders
  // will settle on their own or are waiting on them.
  const qris = railStatus('qris');
  const stripe = railStatus('stripe');
  const filtered = Boolean(statusFilter || q);

  return (
    <section className="p-4 lg:p-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-5">
        <ConsolePageHeader
          title="Orders"
          description="Local QRIS (IDR) and international Stripe payments. Confirm manual QRIS transfers here or close abandoned orders to free up coupons."
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <RailCard icon={<QrCode className="h-4 w-4" aria-hidden="true" />} label="QRIS (IDR)" status={qris} />
          <RailCard
            icon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
            label="Stripe (USD)"
            status={stripe}
          />
        </div>

        <Feedback feedback={feedback} />

        <ConsoleFilterBar
          label="Filter by order status"
          chips={chips}
          active={statusFilter}
          q={q}
          searchId="order-q"
          searchLabel="Search by order reference"
          searchPlaceholder="Search by reference…"
        />

        <ConsoleSectionCard title="Order history" count={rows.length}>
          {rows.length === 0 ? (
            <div className="p-4 sm:p-5">
              <ConsoleEmptyState
                message={
                  filtered
                    ? 'No orders match this filter or search.'
                    : 'No orders yet. Customer checkouts will show up here.'
                }
                action={
                  filtered ? (
                    <Link
                      href="?"
                      className={`inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground hover:bg-muted ${tactileButton} ${focusRing}`}
                    >
                      Show all orders
                    </Link>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <>
              {/* Phone stacked rows (<640px): keeps every field readable with zero horizontal scroll. */}
              <ul className="divide-y divide-border sm:hidden">
                {rows.map((row) => {
                  const currency = isCurrency(row.currency) ? row.currency : 'IDR';
                  const awaitingManual = row.status === 'PENDING' && row.rail === 'qris';
                  const statusMeta = orderStatusMeta(row.status);
                  return (
                    <li key={row.id} className="flex flex-col gap-3 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-xs font-semibold text-foreground [overflow-wrap:anywhere]">
                            {row.reference}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                            {railDisplay(row.rail)}, {row.tier || 'No package'},{' '}
                            {row.createdAt.toLocaleDateString('en-GB')}
                          </p>
                        </div>
                        <ConsoleStatusBadge tone={statusMeta.tone}>{statusMeta.label}</ConsoleStatusBadge>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-base font-semibold text-foreground tabular-nums">
                            {formatMoney(money(row.amount, currency), 'id')}
                          </p>
                          {row.listAmount !== null && (
                            <p className="text-xs text-muted-foreground tabular-nums">
                              Coupon applied, down from {formatMoney(money(row.listAmount, currency), 'id')}
                            </p>
                          )}
                        </div>
                        <ConsoleCopyButton
                          value={row.reference}
                          label="Copy ref"
                          copiedLabel="Copied"
                          ariaLabel={`Copy order reference ${row.reference}`}
                        />
                      </div>

                      {awaitingManual && (
                        <div className="pt-1">
                          <OrderManualActions reference={row.reference} awaitingManual={awaitingManual} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>

              {/* Tablet/desktop hairline table (>=640px). */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Reference
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Rail
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Package
                      </th>
                      <th scope="col" className="px-5 py-3 text-right font-medium">
                        Amount
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Status
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Created
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((row) => {
                      const currency = isCurrency(row.currency) ? row.currency : 'IDR';
                      const awaitingManual = row.status === 'PENDING' && row.rail === 'qris';
                      const statusMeta = orderStatusMeta(row.status);
                      return (
                        <tr
                          key={row.id}
                          className="transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/50 motion-reduce:transition-none"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-medium text-foreground">{row.reference}</span>
                              <ConsoleCopyButton
                                value={row.reference}
                                label="Copy"
                                copiedLabel="Copied"
                                ariaLabel={`Copy order reference ${row.reference}`}
                              />
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-muted-foreground">{railDisplay(row.rail)}</td>
                          <td className="px-5 py-3.5 capitalize text-muted-foreground">{row.tier || '—'}</td>
                          <td className="px-5 py-3.5 text-right tabular-nums">
                            <span className="font-medium text-foreground">
                              {formatMoney(money(row.amount, currency), 'id')}
                            </span>
                            {row.listAmount !== null && (
                              <span className="block text-xs text-muted-foreground">
                                Coupon applied, from {formatMoney(money(row.listAmount, currency), 'id')}
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <ConsoleStatusBadge tone={statusMeta.tone}>{statusMeta.label}</ConsoleStatusBadge>
                          </td>
                          <td className="px-5 py-3.5 text-muted-foreground tabular-nums">
                            {row.createdAt.toLocaleDateString('en-GB')}
                          </td>
                          <td className="px-5 py-3.5">
                            <OrderManualActions reference={row.reference} awaitingManual={awaitingManual} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </ConsoleSectionCard>
      </div>
    </section>
  );
}

function RailCard({
  icon,
  label,
  status,
}: {
  icon: ReactNode;
  label: string;
  status: { available: true; note?: string } | { available: false; reason: string };
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <span className="text-muted-foreground">{icon}</span>
          <span>{label}</span>
        </div>
        <ConsoleStatusBadge tone={status.available ? 'positive' : 'negative'}>
          {status.available ? 'Active' : 'Not active'}
        </ConsoleStatusBadge>
      </div>
      {status.available ? (
        status.note ? (
          <p className="text-xs leading-relaxed text-maybe">{status.note}</p>
        ) : (
          <p className="text-xs leading-relaxed text-muted-foreground">Ready to accept incoming payments.</p>
        )
      ) : (
        <p className="text-xs leading-relaxed text-no">{status.reason}</p>
      )}
    </div>
  );
}

function Feedback({ feedback }: { feedback: Search }) {
  if (feedback.confirmed) {
    return (
      <p role="status" className="rounded-xl border border-yes/30 bg-mint px-4 py-3 text-sm text-foreground">
        Order <span className="font-mono font-medium">{feedback.confirmed}</span> was marked as paid.{' '}
        {feedback.activated === '0'
          ? 'Its invitation was not published automatically (it is already live, was deleted, or uses another theme); the host can publish it.'
          : 'Its invitation is now live.'}
      </p>
    );
  }
  if (feedback.closed) {
    return (
      <p role="status" className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground">
        Order <span className="font-mono font-medium">{feedback.closed}</span> was closed without payment. Any coupon it
        held is free again, and the customer can start a fresh checkout. If a transfer still arrives later, handle it
        manually.
      </p>
    );
  }
  if (feedback.error === 'unconfirmed') {
    return (
      <p role="alert" className="rounded-xl border border-maybe/30 bg-butter px-4 py-3 text-sm text-foreground">
        The result is not confirmed yet. Reload this page; if the order is still pending, you can confirm it again
        safely without recording a duplicate.
      </p>
    );
  }
  if (feedback.error === 'rail') {
    return (
      <p role="alert" className="rounded-xl border border-no/30 bg-blush px-4 py-3 text-sm text-no">
        The payment rail does not match this order. Nothing was marked as paid; check the order details manually.
      </p>
    );
  }
  if (feedback.notice === 'duplicate' || feedback.notice === 'already-final') {
    return (
      <p role="status" className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground">
        That order was already processed. Nothing changed.
      </p>
    );
  }
  if (feedback.error === 'amount') {
    return (
      <p role="alert" className="rounded-xl border border-no/30 bg-blush px-4 py-3 text-sm text-no">
        The amount does not match this order. Nothing was marked as paid; check the order details manually.
      </p>
    );
  }
  if (feedback.error) {
    return (
      <p role="alert" className="rounded-xl border border-no/30 bg-blush px-4 py-3 text-sm text-no">
        That action could not be completed.
      </p>
    );
  }
  return null;
}
