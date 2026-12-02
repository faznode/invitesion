import { and, count, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db/drizzle';
import { guests, invitations, orders, templates, users } from '@/lib/db/schema';
import { getUser } from '@/lib/db/queries';
import { assertAuthorizedAdmin, assertPrivateAdminEntry } from '@/lib/auth/admin-access';
import { rupiah } from '@/lib/invitation/host-logs';
import { invitationPath } from '@/lib/invitation/public-path';

export const dynamic = 'force-dynamic';

const dateFormat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });

const ORDER_STATUS: Record<string, { label: string; tone: string }> = {
  PENDING: { label: 'Menunggu', tone: 'bg-amber-50 text-amber-800 ring-amber-200' },
  PAID: { label: 'Lunas', tone: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  FAILED: { label: 'Gagal', tone: 'bg-rose-50 text-rose-700 ring-rose-200' },
  EXPIRED: { label: 'Kedaluwarsa', tone: 'bg-slate-100 text-slate-600 ring-slate-200' },
};

function invitationBadge(status: string) {
  if (status === 'PUBLISHED') return { label: 'Terbit', tone: 'bg-emerald-50 text-emerald-700 ring-emerald-200' };
  if (status === 'DRAFT') return { label: 'Draf', tone: 'bg-slate-100 text-slate-600 ring-slate-200' };
  return { label: status, tone: 'bg-amber-50 text-amber-800 ring-amber-200' };
}

/** One customer in full: who they are, the live invitations they run (with their guest totals), and every order. */
export default async function CustomerDetailPage({ params }: { params: Promise<{ entry: string; id: string }> }) {
  const { entry, id } = await params;
  assertPrivateAdminEntry(entry);
  assertAuthorizedAdmin(await getUser());
  const customerId = Number(id);
  if (!Number.isInteger(customerId) || customerId <= 0) notFound();

  const [customer] = await db
    .select({ id: users.id, name: users.name, email: users.email, phone: users.phone, createdAt: users.createdAt })
    .from(users)
    .where(and(eq(users.id, customerId), eq(users.role, 'CUSTOMER')))
    .limit(1);
  if (!customer) notFound();

  const [invitationRows, orderRows] = await Promise.all([
    db
      .select({
        id: invitations.id,
        slug: invitations.slug,
        eventType: invitations.eventType,
        status: invitations.status,
        createdAt: invitations.createdAt,
        publishedAt: invitations.publishedAt,
        templateName: templates.name,
      })
      .from(invitations)
      .leftJoin(templates, eq(templates.id, invitations.templateId))
      .where(and(eq(invitations.userId, customerId), isNull(invitations.deletedAt)))
      .orderBy(desc(invitations.createdAt)),
    db
      .select({
        id: orders.id,
        reference: orders.reference,
        status: orders.status,
        tier: orders.tier,
        amount: orders.amount,
        createdAt: orders.createdAt,
        paidAt: orders.paidAt,
      })
      .from(orders)
      .where(eq(orders.userId, customerId))
      .orderBy(desc(orders.createdAt)),
  ]);

  const invitationIds = invitationRows.map((row) => row.id);
  const guestTallies = invitationIds.length
    ? await db
        .select({
          invitationId: guests.invitationId,
          total: count(),
          confirmed: sql<number>`count(*) filter (where ${guests.rsvpStatus} = 'CONFIRMED')`.mapWith(Number),
        })
        .from(guests)
        .where(inArray(guests.invitationId, invitationIds))
        .groupBy(guests.invitationId)
    : [];
  const guestsByInvitation = new Map(guestTallies.map((row) => [row.invitationId, row]));
  const totalGuests = guestTallies.reduce((sum, row) => sum + row.total, 0);
  const paidOrders = orderRows.filter((row) => row.status === 'PAID');
  const totalPaid = paidOrders.reduce((sum, row) => sum + row.amount, 0);
  const consoleHref = (path: string) => `/admin/${entry}/${path}`;

  return (
    <section className="p-4 lg:p-8">
      <div className="mx-auto max-w-6xl">
        <nav aria-label="Breadcrumb" className="text-sm">
          <ol className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
            <li>
              <Link href={consoleHref('customers')} className="font-medium hover:text-slate-900 hover:underline">
                Customer
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="truncate font-medium text-slate-900">
              {customer.name || customer.email}
            </li>
          </ol>
        </nav>

        <header className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
          <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-100 text-base font-bold text-brand-700">
            {(customer.name || customer.email).slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold text-slate-900">{customer.name || 'Tanpa nama'}</h1>
            <p className="mt-1 break-all text-sm text-muted-foreground">
              {customer.email}
              {customer.phone ? ` · ${customer.phone}` : ''} · bergabung {dateFormat.format(customer.createdAt)}
            </p>
          </div>
        </header>

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border bg-white p-4 shadow-sm">
            <dt className="text-xs font-medium text-muted-foreground">Undangan aktif</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{invitationRows.length}</dd>
          </div>
          <div className="rounded-xl border bg-white p-4 shadow-sm">
            <dt className="text-xs font-medium text-muted-foreground">Tamu di semua undangan</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{totalGuests}</dd>
          </div>
          <div className="col-span-2 rounded-xl border bg-white p-4 shadow-sm sm:col-span-1">
            <dt className="text-xs font-medium text-muted-foreground">Total dibayar</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{rupiah(totalPaid)}</dd>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {paidOrders.length} dari {orderRows.length} pesanan lunas
            </p>
          </div>
        </dl>

        <section aria-labelledby="customer-invitations" className="mt-8 overflow-hidden rounded-xl border bg-white shadow-sm">
          <h2 id="customer-invitations" className="border-b px-4 py-3 text-sm font-semibold sm:px-5">
            Undangan
          </h2>
          {invitationRows.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">Belum ada undangan aktif.</p>
          ) : (
            <ul className="divide-y">
              {invitationRows.map((row) => {
                const badge = invitationBadge(row.status);
                const tally = guestsByInvitation.get(row.id);
                return (
                  <li key={row.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={consoleHref(`invitations?q=${encodeURIComponent(row.slug)}`)}
                        className="font-medium text-slate-900 hover:text-brand-700 hover:underline"
                      >
                        /{row.slug}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        <span className="capitalize">{row.eventType}</span>
                        {row.templateName ? ` · ${row.templateName}` : ''} · dibuat {dateFormat.format(row.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-xs tabular-nums text-slate-600">
                        {tally ? `${tally.total} tamu · ${tally.confirmed} hadir` : 'Belum ada tamu'}
                      </p>
                      <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${badge.tone}`}>{badge.label}</span>
                      {row.status === 'PUBLISHED' && (
                        <a
                          href={invitationPath(row.slug)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-brand-700 hover:underline"
                        >
                          Buka<span className="sr-only"> undangan /{row.slug}</span>
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="customer-orders" className="mt-6 overflow-hidden rounded-xl border bg-white shadow-sm">
          <h2 id="customer-orders" className="border-b px-4 py-3 text-sm font-semibold sm:px-5">
            Pesanan
          </h2>
          {orderRows.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">Belum ada pesanan.</p>
          ) : (
            <ul className="divide-y">
              {orderRows.map((row) => {
                const status = ORDER_STATUS[row.status] ?? { label: row.status, tone: 'bg-slate-100 text-slate-600 ring-slate-200' };
                return (
                  <li key={row.id} className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={consoleHref(row.reference ? `orders?q=${encodeURIComponent(row.reference)}` : 'orders')}
                        className="break-all font-mono text-xs font-medium text-slate-900 hover:text-brand-700 hover:underline"
                      >
                        {row.reference ?? `Pesanan #${row.id}`}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Paket {row.tier ?? '—'} · dibuat {dateFormat.format(row.createdAt)}
                        {row.paidAt ? ` · lunas ${dateFormat.format(row.paidAt)}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className="text-sm font-medium tabular-nums text-slate-900">{rupiah(row.amount)}</p>
                      <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${status.tone}`}>{status.label}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </section>
  );
}
