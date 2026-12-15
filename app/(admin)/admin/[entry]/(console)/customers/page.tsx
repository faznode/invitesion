import { and, count, desc, eq, ilike, inArray, isNull, or, sql, sum } from 'drizzle-orm';
import Link from 'next/link';
import { db } from '@/lib/db/drizzle';
import { invitations, orders, users } from '@/lib/db/schema';
import { getUser } from '@/lib/db/queries';
import { assertAuthorizedAdmin, assertPrivateAdminEntry } from '@/lib/auth/admin-access';
import { rupiah } from '@/lib/invitation/host-logs';
import { ConsoleFilterBar, likePattern, readConsoleQuery } from '@/components/admin/console-filter-bar';
import {
  ConsoleEmptyState,
  ConsoleKpiStrip,
  ConsolePageHeader,
  ConsoleSectionCard,
} from '@/components/admin/console-primitives';

export const dynamic = 'force-dynamic';

const SEGMENTS = [
  { value: 'paid', label: 'Has paid' },
  { value: 'unpaid', label: 'Has not paid' },
] as const;

const LIST_LIMIT = 200;
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const quietLink = `inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`;

export default async function CustomerPage({
  params,
  searchParams,
}: {
  params: Promise<{ entry: string }>;
  searchParams: Promise<{ segment?: string; q?: string }>;
}) {
  assertAuthorizedAdmin(await getUser());
  const { entry } = await params;
  assertPrivateAdminEntry(entry);
  const detailHref = (customerId: number) => `/admin/${entry}/customers/${customerId}`;
  const query = await searchParams;
  const segment = SEGMENTS.find((item) => item.value === query.segment)?.value ?? null;
  const q = readConsoleQuery(query.q);
  const pattern = likePattern(q);

  // Staff accounts are not customers; listing them here inflated the roster and
  // contradicted the CUSTOMER-only count on the overview page.
  const isCustomer = eq(users.role, 'CUSTOMER');
  const search = q
    ? or(ilike(users.name, pattern), ilike(users.email, pattern), ilike(users.phone, pattern))
    : undefined;
  const hasPaidOrder = sql`exists (select 1 from ${orders} where ${orders.userId} = ${users.id} and ${orders.status} = 'PAID')`;
  const segmentWhere =
    segment === 'paid' ? hasPaidOrder : segment === 'unpaid' ? sql`not ${hasPaidOrder}` : undefined;

  const [tally] = await db
    .select({ total: count(), paid: sql<number>`count(*) filter (where ${hasPaidOrder})`.mapWith(Number) })
    .from(users)
    .where(and(isCustomer, search));

  const rows = await db
    .select({ id: users.id, name: users.name, email: users.email, phone: users.phone, createdAt: users.createdAt })
    .from(users)
    .where(and(isCustomer, search, segmentWhere))
    .orderBy(desc(users.createdAt))
    .limit(LIST_LIMIT);

  const ids = rows.map((row) => row.id);
  const invitationTallies = ids.length
    ? await db
        .select({ userId: invitations.userId, n: count() })
        .from(invitations)
        .where(and(inArray(invitations.userId, ids), isNull(invitations.deletedAt)))
        .groupBy(invitations.userId)
    : [];
  const paidTallies = ids.length
    ? await db
        .select({ userId: orders.userId, n: count(), amount: sum(orders.amount).mapWith(Number) })
        .from(orders)
        .where(and(inArray(orders.userId, ids), eq(orders.status, 'PAID')))
        .groupBy(orders.userId)
    : [];
  const invitationsByCustomer = new Map(invitationTallies.map((row) => [row.userId, row.n]));
  const paidByCustomer = new Map(paidTallies.map((row) => [row.userId, { n: row.n, amount: row.amount ?? 0 }]));

  const total = tally?.total ?? 0;
  const paid = tally?.paid ?? 0;
  const unpaid = total - paid;
  const chips = [
    { value: null, label: 'All', count: total },
    { value: 'paid', label: 'Has paid', count: paid },
    { value: 'unpaid', label: 'Has not paid', count: unpaid },
  ];
  const heading = SEGMENTS.find((item) => item.value === segment)?.label ?? 'All customers';
  const isFiltered = Boolean(segment || q);
  const countSummary = `${rows.length}${rows.length === LIST_LIMIT ? '+' : ''} ${rows.length === 1 ? 'account' : 'accounts'}${q ? ` matching "${q}"` : ''}`;

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <ConsolePageHeader
          title="Customers"
          description="Registered customer accounts with their active invitations and paid orders."
        />

        <ConsoleKpiStrip
          label="Customer summary"
          items={[
            { label: 'Total customers', value: total },
            { label: 'Has paid', value: paid },
            { label: 'Has not paid', value: unpaid },
          ]}
        />

        <ConsoleFilterBar
          label="Filter customers"
          param="segment"
          chips={chips}
          active={segment}
          q={q}
          searchId="customer-q"
          searchLabel="Search customers"
          searchPlaceholder="Name, email, or phone"
        />

        <ConsoleSectionCard
          title={heading}
          count={countSummary}
          action={
            isFiltered ? (
              <Link href="?" className={quietLink}>
                Reset filter
              </Link>
            ) : undefined
          }
        >
          {rows.length === 0 ? (
            <div className="p-4 sm:p-6">
              <ConsoleEmptyState
                message={isFiltered ? 'No customer matches this filter.' : 'No customers have signed up yet.'}
                action={
                  isFiltered ? (
                    <Link href="?" className={quietLink}>
                      Reset filter
                    </Link>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <>
              <ul className="divide-y divide-border sm:hidden">
                {rows.map((row) => {
                  const paidOrders = paidByCustomer.get(row.id);
                  return (
                    <li key={row.id} className="flex flex-col gap-3 px-4 py-4">
                      <Link
                        href={detailHref(row.id)}
                        className={`flex min-h-11 min-w-0 items-center gap-3 rounded-lg transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/60 active:scale-[0.99] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`}
                      >
                        <span
                          aria-hidden="true"
                          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border bg-muted text-xs font-semibold text-foreground"
                        >
                          {(row.name || row.email).slice(0, 1).toUpperCase()}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            dir="auto"
                            className="block font-medium text-foreground [overflow-wrap:anywhere]"
                          >
                            {row.name || 'No name'}
                          </span>
                          <span className="mt-0.5 block break-all text-xs text-muted-foreground">{row.email}</span>
                        </span>
                      </Link>
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-3 text-xs">
                        <div>
                          <dt className="text-muted-foreground">Invitations</dt>
                          <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                            {invitationsByCustomer.get(row.id) ?? 0}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Paid orders</dt>
                          <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                            {paidOrders ? (
                              <span>
                                {rupiah(paidOrders.amount)} ({paidOrders.n})
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Phone</dt>
                          <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                            {row.phone || <span className="text-muted-foreground">—</span>}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Joined</dt>
                          <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                            {dateFormat.format(row.createdAt)}
                          </dd>
                        </div>
                      </dl>
                    </li>
                  );
                })}
              </ul>

              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[48rem] text-left text-sm">
                  <thead className="border-b border-border text-xs text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Customer
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Phone
                      </th>
                      <th scope="col" className="px-5 py-3 text-right font-medium">
                        Invitations
                      </th>
                      <th scope="col" className="px-5 py-3 text-right font-medium">
                        Paid orders
                      </th>
                      <th scope="col" className="px-5 py-3 font-medium">
                        Joined
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((row) => {
                      const paidOrders = paidByCustomer.get(row.id);
                      return (
                        <tr
                          key={row.id}
                          className="transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/60 motion-reduce:transition-none"
                        >
                          <td className="px-5 py-2.5">
                            <Link
                              href={detailHref(row.id)}
                              className={`inline-flex min-h-11 flex-col justify-center rounded-md px-1 -ml-1 text-foreground hover:underline ${focusRing}`}
                            >
                              <span dir="auto" className="font-medium [overflow-wrap:anywhere]">
                                {row.name || 'No name'}
                              </span>
                              <span className="text-xs text-muted-foreground">{row.email}</span>
                            </Link>
                          </td>
                          <td className="px-5 py-2.5 tabular-nums text-muted-foreground">{row.phone || '—'}</td>
                          <td className="px-5 py-2.5 text-right tabular-nums text-foreground">
                            {invitationsByCustomer.get(row.id) ?? 0}
                          </td>
                          <td className="px-5 py-2.5 text-right tabular-nums">
                            {paidOrders ? (
                              <>
                                <span className="font-medium text-foreground">{rupiah(paidOrders.amount)}</span>
                                <span className="block text-xs text-muted-foreground">
                                  {paidOrders.n} {paidOrders.n === 1 ? 'order' : 'orders'}
                                </span>
                              </>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-5 py-2.5 tabular-nums text-muted-foreground">
                            {dateFormat.format(row.createdAt)}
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
