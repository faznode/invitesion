import { and, count, desc, eq, ilike } from 'drizzle-orm';
import { CheckCircle2, QrCode, CreditCard, XCircle } from 'lucide-react';
import Link from 'next/link';
import { getUser } from '@/lib/db/queries';
import { db } from '@/lib/db/drizzle';
import { orders } from '@/lib/db/schema';
import { assertAuthorizedAdmin } from '@/lib/auth/admin-access';
import { formatMoney, isCurrency, money } from '@/lib/payment/money';
import { railStatus } from '@/lib/payment/registry';
import { closeOrderUnpaid, confirmOrderPaid } from './actions';

export const dynamic = 'force-dynamic';

type Search = { confirmed?: string; activated?: string; closed?: string; notice?: string; error?: string; status?: string; q?: string };

const ORDER_FILTERS = [
  { status: 'PENDING', label: 'Pending' },
  { status: 'PAID', label: 'Paid' },
  { status: 'FAILED', label: 'Failed' },
  { status: 'EXPIRED', label: 'Expired' },
] as const;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Search> }) {
  assertAuthorizedAdmin(await getUser());
  const feedback = await searchParams;

  // Filters live in the URL (shareable, back-button friendly) and only narrow the query; both values are bound parameters.
  const statusFilter = ORDER_FILTERS.find((filter) => filter.status === feedback.status)?.status ?? null;
  const q = typeof feedback.q === 'string' ? feedback.q.trim().slice(0, 64) : '';
  const rows = await db
    .select()
    .from(orders)
    .where(and(statusFilter ? eq(orders.status, statusFilter) : undefined, q ? ilike(orders.reference, `%${q}%`) : undefined))
    .orderBy(desc(orders.createdAt));
  const counts = new Map(
    (await db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status)).map((row) => [String(row.status), row.n]),
  );
  const total = [...counts.values()].reduce((sum, n) => sum + n, 0);
  const chips = [{ status: null, label: 'All', n: total }, ...ORDER_FILTERS.map((filter) => ({ ...filter, n: counts.get(filter.status) ?? 0 }))];

  // Surfaced rather than assumed: an operator needs to know whether QRIS orders
  // will settle on their own or are waiting on them.
  const qris = railStatus('qris');
  const stripe = railStatus('stripe');

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-sm font-medium text-brand-700">Transactions</p>
        <h1 className="mt-1 text-2xl font-semibold">Orders &amp; payments</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          QRIS for local payments (IDR), Stripe for international ones.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <RailCard icon={<QrCode className="h-4 w-4" />} label="QRIS · local (IDR)" status={qris} />
          <RailCard icon={<CreditCard className="h-4 w-4" />} label="Stripe · international" status={stripe} />
        </div>

        <Feedback feedback={feedback} />

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label="Filter by order status" className="flex flex-wrap gap-2">
            {chips.map((chip) => {
              const active = chip.status === statusFilter;
              const params = new URLSearchParams();
              if (chip.status) params.set('status', chip.status);
              if (q) params.set('q', q);
              const query = params.toString();
              return (
                <Link
                  key={chip.label}
                  href={query ? `?${query}` : '?'}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ring-1 transition ${
                    active ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {chip.label}
                  <span className={`tabular-nums ${active ? 'text-white/80' : 'text-slate-500'}`}>{chip.n}</span>
                </Link>
              );
            })}
          </nav>
          <form method="get" role="search" className="flex gap-2">
            {statusFilter && <input type="hidden" name="status" value={statusFilter} />}
            <label htmlFor="order-q" className="sr-only">
              Search by order reference
            </label>
            <input
              id="order-q"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Search a reference…"
              maxLength={64}
              className="min-h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm sm:w-56"
            />
            <button type="submit" className="min-h-9 shrink-0 rounded-lg bg-brand-600 px-3 text-xs font-semibold text-white transition hover:bg-brand-700">
              Search
            </button>
          </form>
        </div>

        <div className="mt-6 overflow-x-auto rounded-xl border bg-white shadow-sm">
          <table className="min-w-[56rem] w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-medium">Reference</th>
                <th className="px-5 py-3 font-medium">Rail</th>
                <th className="px-5 py-3 font-medium">Package</th>
                <th className="px-5 py-3 font-medium">Amount</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Created</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((row) => {
                const currency = isCurrency(row.currency) ? row.currency : 'IDR';
                const awaitingManual = row.status === 'PENDING' && row.rail === 'qris';
                return (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-mono text-xs font-medium">{row.reference}</td>
                    <td className="px-5 py-4 uppercase text-muted-foreground">{row.rail}</td>
                    <td className="px-5 py-4 text-muted-foreground">{row.tier || '—'}</td>
                    <td className="px-5 py-4">
                      {formatMoney(money(row.amount, currency), 'id')}
                      {row.listAmount !== null && (
                        <span className="block text-xs text-muted-foreground">
                          coupon · from {formatMoney(money(row.listAmount, currency), 'id')}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs ${
                          row.status === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700'
                            : row.status === 'PENDING'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-muted-foreground">{row.createdAt.toLocaleDateString('en-GB')}</td>
                    <td className="px-5 py-4">
                      {awaitingManual ? (
                        <div className="flex flex-wrap gap-2">
                          <form action={confirmOrderPaid}>
                            <input type="hidden" name="reference" value={row.reference} />
                            <button
                              type="submit"
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-emerald-700 px-3 text-xs font-semibold text-white transition hover:bg-emerald-800"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                              Mark as paid
                            </button>
                          </form>
                          {/* G-053: an abandoned manual order would otherwise hold its coupon redemption for good. */}
                          <form action={closeOrderUnpaid}>
                            <input type="hidden" name="reference" value={row.reference} />
                            <button
                              type="submit"
                              aria-label={`Close without payment: order ${row.reference}`}
                              className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-slate-300 px-3 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
                            >
                              <XCircle className="h-3.5 w-3.5" aria-hidden />
                              Close without payment
                            </button>
                          </form>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-muted-foreground">
                    No order matches.{' '}
                    <Link href="?" className="font-semibold text-brand-700 underline underline-offset-2">
                      Show all
                    </Link>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {rows.length === 0 && <p className="p-12 text-center text-sm text-muted-foreground">No orders yet.</p>}
        </div>
      </div>
    </section>
  );
}

function RailCard({
  icon,
  label,
  status,
}: {
  icon: React.ReactNode;
  label: string;
  status: { available: true; note?: string } | { available: false; reason: string };
}) {
  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <span className="text-brand-600">{icon}</span>
        {label}
      </div>
      {status.available ? (
        <>
          <p className="mt-2 text-xs font-medium text-emerald-700">Active</p>
          {status.note && <p className="mt-1 text-[11px] leading-5 text-amber-700">{status.note}</p>}
        </>
      ) : (
        <p className="mt-2 text-[11px] leading-5 text-rose-700">Not active — {status.reason}</p>
      )}
    </div>
  );
}

function Feedback({ feedback }: { feedback: Search }) {
  if (feedback.confirmed) {
    return (
      <p className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
        Order {feedback.confirmed} was marked as paid.{' '}
        {feedback.activated === '0'
          ? 'Its invitation was not published automatically (it is already live, was deleted, or has another theme); the owner can publish it.'
          : 'Its invitation was published.'}
      </p>
    );
  }
  if (feedback.closed) {
    return (
      <p role="status" className="mt-6 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800">
        Order {feedback.closed} was closed without payment. The coupon it used is available again, and the customer can start
        a new payment. If the transfer arrives after all, this order can no longer be marked as paid: handle it by hand.
      </p>
    );
  }
  if (feedback.error === 'unconfirmed') {
    return (
      <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        The result is not confirmed yet. Reload this list; if the order is still pending, confirm once more (it is safe: nothing is recorded twice).
      </p>
    );
  }
  if (feedback.error === 'rail') {
    return (
      <p className="mt-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
        The payment rail does not match the order. Not marked as paid — check by hand.
      </p>
    );
  }
  if (feedback.notice === 'duplicate' || feedback.notice === 'already-final') {
    return (
      <p className="mt-6 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
        That order was already processed. Nothing changed.
      </p>
    );
  }
  if (feedback.error === 'amount') {
    return (
      <p className="mt-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
        The amount does not match the order. Not marked as paid — check by hand.
      </p>
    );
  }
  if (feedback.error) {
    return (
      <p className="mt-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
        That action could not be completed.
      </p>
    );
  }
  return null;
}
