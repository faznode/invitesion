import { and, count, desc, eq, ilike, inArray, isNull, or, sql, sum } from 'drizzle-orm';
import Link from 'next/link';
import { db } from '@/lib/db/drizzle';
import { invitations, orders, users } from '@/lib/db/schema';
import { getUser } from '@/lib/db/queries';
import { assertAuthorizedAdmin } from '@/lib/auth/admin-access';
import { rupiah } from '@/lib/invitation/host-logs';
import { ConsoleFilterBar, likePattern, readConsoleQuery } from '@/components/admin/console-filter-bar';

export const dynamic = 'force-dynamic';

const SEGMENTS = [
  { value: 'paid', label: 'Sudah bayar' },
  { value: 'unpaid', label: 'Belum bayar' },
] as const;

const LIST_LIMIT = 200;
const dateFormat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });

export default async function CustomerPage({
  params,
  searchParams,
}: {
  params: Promise<{ entry: string }>;
  searchParams: Promise<{ segment?: string; q?: string }>;
}) {
  assertAuthorizedAdmin(await getUser());
  const { entry } = await params;
  const detailHref = (customerId: number) => `/admin/${entry}/customers/${customerId}`;
  const query = await searchParams;
  const segment = SEGMENTS.find((item) => item.value === query.segment)?.value ?? null;
  const q = readConsoleQuery(query.q);
  const pattern = likePattern(q);

  // Staff accounts are not customers; listing them here inflated the roster and
  // contradicted the CUSTOMER-only count on the overview page.
  const isCustomer = eq(users.role, 'CUSTOMER');
  const search = q ? or(ilike(users.name, pattern), ilike(users.email, pattern), ilike(users.phone, pattern)) : undefined;
  const hasPaidOrder = sql`exists (select 1 from ${orders} where ${orders.userId} = ${users.id} and ${orders.status} = 'PAID')`;
  const segmentWhere = segment === 'paid' ? hasPaidOrder : segment === 'unpaid' ? sql`not ${hasPaidOrder}` : undefined;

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
  const chips = [
    { value: null, label: 'Semua', count: total },
    { value: 'paid', label: 'Sudah bayar', count: paid },
    { value: 'unpaid', label: 'Belum bayar', count: total - paid },
  ];
  const heading = SEGMENTS.find((item) => item.value === segment)?.label ?? 'Semua customer';
  const isFiltered = Boolean(segment || q);

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-sm font-medium text-brand-600">Ruang kerja</p>
        <h1 className="mt-1 text-2xl font-semibold">Customer</h1>
        <p className="mt-2 text-sm text-muted-foreground">Kelola semua akun customer yang terdaftar, lengkap dengan undangan dan pembayarannya.</p>

        <div className="mt-6">
          <ConsoleFilterBar
            label="Filter customer"
            param="segment"
            chips={chips}
            active={segment}
            q={q}
            searchId="customer-q"
            searchLabel="Cari customer"
            searchPlaceholder="Nama, email, atau telepon…"
          />
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
            <h2 className="text-sm font-semibold">
              {heading}
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                {rows.length}
                {rows.length === LIST_LIMIT ? '+' : ''} akun{q ? ` untuk “${q}”` : ''}
              </span>
            </h2>
            {isFiltered && (
              <Link href="?" className="text-xs font-semibold text-brand-700 hover:underline">
                Reset filter
              </Link>
            )}
          </div>

          <ul className="divide-y sm:hidden">
            {rows.map((row) => {
              const paidOrders = paidByCustomer.get(row.id);
              return (
                <li key={row.id} className="flex flex-col gap-3 px-4 py-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                      {(row.name || row.email).slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <Link href={detailHref(row.id)} className="font-medium text-slate-900 hover:text-brand-700 hover:underline">
                        {row.name || 'Tanpa nama'}
                      </Link>
                      <p className="mt-0.5 break-all text-xs text-muted-foreground">{row.email}</p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-xs">
                    <div>
                      <dt className="text-muted-foreground">Undangan</dt>
                      <dd className="mt-0.5 font-medium tabular-nums text-slate-700">{invitationsByCustomer.get(row.id) ?? 0}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Pesanan lunas</dt>
                      <dd className="mt-0.5 font-medium tabular-nums text-slate-700">
                        {paidOrders ? `${paidOrders.n} · ${rupiah(paidOrders.amount)}` : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Telepon</dt>
                      <dd className="mt-0.5 font-medium text-slate-700">{row.phone || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Bergabung</dt>
                      <dd className="mt-0.5 font-medium text-slate-700">{dateFormat.format(row.createdAt)}</dd>
                    </div>
                  </dl>
                </li>
              );
            })}
          </ul>

          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[48rem] text-left text-sm">
              <thead className="border-b bg-slate-50 text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">Customer</th>
                  <th scope="col" className="px-5 py-3 font-medium">Telepon</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">Undangan</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">Pesanan lunas</th>
                  <th scope="col" className="px-5 py-3 font-medium">Bergabung</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((row) => {
                  const paidOrders = paidByCustomer.get(row.id);
                  return (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <Link href={detailHref(row.id)} className="font-medium hover:text-brand-700 hover:underline">
                          {row.name || 'Tanpa nama'}
                        </Link>
                        <p className="text-xs text-muted-foreground">{row.email}</p>
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">{row.phone || '—'}</td>
                      <td className="px-5 py-4 text-right tabular-nums">{invitationsByCustomer.get(row.id) ?? 0}</td>
                      <td className="px-5 py-4 text-right tabular-nums">
                        {paidOrders ? (
                          <>
                            <span className="font-medium text-slate-900">{rupiah(paidOrders.amount)}</span>
                            <span className="block text-xs text-muted-foreground">{paidOrders.n} pesanan</span>
                          </>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">{dateFormat.format(row.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {rows.length === 0 && (
            <p className="p-10 text-center text-sm text-muted-foreground">
              {isFiltered ? 'Tidak ada customer yang cocok dengan filter ini.' : 'Belum ada customer.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
