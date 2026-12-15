import { and, count, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { db } from '@/lib/db/drizzle';
import { guests, invitations, orders, templates, users } from '@/lib/db/schema';
import { getUser } from '@/lib/db/queries';
import { assertAuthorizedAdmin, assertPrivateAdminEntry } from '@/lib/auth/admin-access';
import { rupiah } from '@/lib/invitation/host-logs';
import { invitationPath } from '@/lib/invitation/public-path';
import { ConsoleCopyButton } from '@/components/admin/console-copy-button';
import {
  ConsoleEmptyState,
  ConsoleKpiStrip,
  ConsolePageHeader,
  ConsoleSectionCard,
  ConsoleStatusBadge,
  type ConsoleStatusTone,
} from '@/components/admin/console-primitives';

export const dynamic = 'force-dynamic';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const actionLink = `inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted active:scale-[0.98] motion-reduce:transition-none motion-reduce:transform-none ${focusRing}`;

const ORDER_STATUS: Record<string, { label: string; tone: ConsoleStatusTone }> = {
  PENDING: { label: 'Pending', tone: 'caution' },
  PAID: { label: 'Paid', tone: 'positive' },
  FAILED: { label: 'Failed', tone: 'negative' },
  EXPIRED: { label: 'Expired', tone: 'neutral' },
};

function invitationBadge(status: string): { label: string; tone: ConsoleStatusTone } {
  if (status === 'PUBLISHED') return { label: 'Live', tone: 'positive' };
  if (status === 'DRAFT') return { label: 'Draft', tone: 'neutral' };
  return { label: status, tone: 'caution' };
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
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <div className="flex flex-col gap-3">
          <ConsolePageHeader
            backHref={consoleHref('customers')}
            backLabel="All customers"
            title={customer.name || 'No name'}
            action={
              <ConsoleCopyButton
                value={customer.email}
                label="Copy email"
                copiedLabel="Email copied"
                ariaLabel={`Copy email ${customer.email}`}
              />
            }
          />
          <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <div className="min-w-0">
              <dt className="sr-only">Email</dt>
              <dd className="break-all text-foreground">{customer.email}</dd>
            </div>
            {customer.phone && (
              <div>
                <dt className="sr-only">Phone</dt>
                <dd className="tabular-nums">{customer.phone}</dd>
              </div>
            )}
            <div>
              <dt className="sr-only">Joined</dt>
              <dd className="tabular-nums">Joined {dateFormat.format(customer.createdAt)}</dd>
            </div>
          </dl>
        </div>

        <ConsoleKpiStrip
          label="Customer summary"
          items={[
            { label: 'Active invitations', value: invitationRows.length },
            { label: 'Guests across all invitations', value: totalGuests },
            {
              label: 'Total paid',
              value: rupiah(totalPaid),
              detail: `${paidOrders.length} of ${orderRows.length} orders paid`,
            },
          ]}
        />

        <ConsoleSectionCard title="Invitations" count={invitationRows.length}>
          {invitationRows.length === 0 ? (
            <div className="p-4 sm:p-6">
              <ConsoleEmptyState message="No active invitations yet." />
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {invitationRows.map((row) => {
                const badge = invitationBadge(row.status);
                const tally = guestsByInvitation.get(row.id);
                return (
                  <li
                    key={row.id}
                    className="flex flex-col gap-3 px-4 py-4 transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/60 motion-reduce:transition-none sm:flex-row sm:items-center sm:px-5"
                  >
                    <div className="min-w-0 flex-1">
                      <Link
                        href={consoleHref(`invitations?q=${encodeURIComponent(row.slug)}`)}
                        className={`inline-flex min-h-11 items-center rounded-md font-medium text-foreground hover:underline ${focusRing}`}
                      >
                        <span className="break-all">/{row.slug}</span>
                      </Link>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span className="capitalize">{row.eventType}</span>
                        {row.templateName && <span>{row.templateName}</span>}
                        <span className="tabular-nums">Created {dateFormat.format(row.createdAt)}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {tally ? `${tally.total} guests, ${tally.confirmed} attending` : 'No guests yet'}
                      </span>
                      <ConsoleStatusBadge tone={badge.tone}>{badge.label}</ConsoleStatusBadge>
                      {row.status === 'PUBLISHED' && (
                        <a
                          href={invitationPath(row.slug)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={actionLink}
                        >
                          <span>Open</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="sr-only"> invitation /{row.slug}</span>
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </ConsoleSectionCard>

        <ConsoleSectionCard title="Orders" count={orderRows.length}>
          {orderRows.length === 0 ? (
            <div className="p-4 sm:p-6">
              <ConsoleEmptyState message="No orders yet." />
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {orderRows.map((row) => {
                const status = ORDER_STATUS[row.status] ?? { label: row.status, tone: 'neutral' as ConsoleStatusTone };
                return (
                  <li
                    key={row.id}
                    className="flex flex-col gap-3 px-4 py-4 transition-[background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/60 motion-reduce:transition-none sm:flex-row sm:items-center sm:gap-4 sm:px-5"
                  >
                    <div className="min-w-0 flex-1">
                      <Link
                        href={consoleHref(row.reference ? `orders?q=${encodeURIComponent(row.reference)}` : 'orders')}
                        className={`inline-flex min-h-11 items-center rounded-md break-all font-mono text-xs font-medium text-foreground hover:underline ${focusRing}`}
                      >
                        {row.reference ?? `Order #${row.id}`}
                      </Link>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span>Package {row.tier ?? '—'}</span>
                        <span className="tabular-nums">Created {dateFormat.format(row.createdAt)}</span>
                        {row.paidAt && <span className="tabular-nums">Paid {dateFormat.format(row.paidAt)}</span>}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-sm font-medium tabular-nums text-foreground">{rupiah(row.amount)}</span>
                      <ConsoleStatusBadge tone={status.tone}>{status.label}</ConsoleStatusBadge>
                      {row.reference && (
                        <ConsoleCopyButton
                          value={row.reference}
                          label="Copy ref"
                          copiedLabel="Copied"
                          ariaLabel={`Copy order reference ${row.reference}`}
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </ConsoleSectionCard>
      </div>
    </section>
  );
}
