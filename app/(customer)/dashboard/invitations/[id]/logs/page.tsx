import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { Download } from 'lucide-react';
import {
  DashboardMetricStrip,
  DashboardNotice,
  DashboardPageHeader,
} from '@/components/dashboard/dashboard-primitives';
import { getUser } from '@/lib/db/queries';
import { metadataBehindFlag } from '@/lib/flag-metadata';
import { isFlagOn } from '@/lib/flags';
import { familySidesApply, logTotals, parseId, planTables, rupiah, sideLabels, sideOrder, tableUse } from '@/lib/invitation/host-logs';
import { loadHostLogs } from '@/lib/invitation/host-logs-db';
import { accessFor } from '@/lib/invitation/members-db';
import { GiftsSection } from './gifts-section';
import { GuestsSection } from './guests-section';
import { TablesSection } from './tables-section';

export const dynamic = 'force-dynamic';

// AR-74: the page answers not found while HOST_LOGS is off, and then it names no title either.
export function generateMetadata(): Metadata {
  return metadataBehindFlag('HOST_LOGS', { title: 'Tables, souvenirs & gifts', robots: { index: false, follow: false } });
}

const NOTICES: Record<string, string> = {
  'table-added': 'Table added.',
  'table-saved': 'Table updated.',
  'table-deleted': 'Table deleted. Guests seated there are now unassigned.',
  'seat-saved': 'Guest seat saved.',
  'souvenir-given': 'Souvenir marked as given.',
  'souvenir-already': 'This guest already has a souvenir on record; the original time was kept.',
  'souvenir-cleared': 'Souvenir record removed.',
  'gift-recorded': 'Gift logged.',
  'gift-replayed': 'This gift was already logged, so no duplicate was added.',
  'gift-saved': 'Gift updated.',
  'gift-deleted': 'Gift deleted.',
};

const ERRORS: Record<string, string> = {
  'table-invalid': 'Enter a table name (up to 60 characters). Leave capacity blank or pick 1 to 100.',
  'table-duplicate': 'A table with that name already exists.',
  'table-full': 'You already have 200 tables. Delete an unused table first.',
  'table-notfound': 'That table was not found. It may already have been deleted.',
  'seat-invalid': 'Pick a table from the list. Seat labels can be up to 20 characters.',
  'guest-notfound': 'That guest or table was not found on this invitation.',
  'gift-invalid': 'Check the gift details: choose a kind, enter rupiah digits only for the amount, and keep notes under 300 characters.',
  'gift-giver': 'Pick a guest from the list or type the giver name.',
  'gift-key-reused': 'This form was already submitted for another gift. Reload the page to log a new one.',
  'gift-full': 'This invitation has reached the 5,000 gift log limit.',
  'gift-notfound': 'That gift or guest was not found on this invitation.',
  'gift-side': 'A family side can be chosen on a wedding invitation only.',
};

const EXPORT_BUTTON =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none';

/**
 * G-045 (D-058): the owner's day-of logs: seating tables and each guest's table and seat, souvenirs handed out, and a
 * private gift log, with CSV exports. Owner only (`manage`); flag off: 404. Nothing here reaches a guest page, a public
 * payload or the check-in desk.
 */
function importNotice(added: string | undefined): string {
  const count = parseId(added ?? '');
  if (!count) return 'Every table from the seating plan is already in your list.';
  return `${count} ${count === 1 ? 'table' : 'tables'} copied from the seating plan.`;
}

export default async function HostLogsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string; error?: string; guest?: string; added?: string }>;
}) {
  const user = await getUser();
  if (!user || user.role === 'ADMIN') redirect('/sign-in');
  if (!isFlagOn('HOST_LOGS')) notFound();
  const id = parseId((await params).id);
  const access = id === null ? null : await accessFor(user.id, id, 'manage');
  if (!access || id === null) notFound();
  const [logs, q] = await Promise.all([loadHostLogs(id), searchParams]);
  const totals = logTotals(logs.guests, logs.gifts);
  const logged = new Set(logs.tables.map((table) => table.name));
  const planPending = planTables(access.invitation.config).filter((table) => !logged.has(table.name)).length;
  const notice = q.notice === 'tables-imported' ? importNotice(q.added) : q.notice ? NOTICES[q.notice] : undefined;
  const error = q.error ? ERRORS[q.error] : undefined;
  const base = `/dashboard/invitations/${id}`;

  return (
    <section className="min-h-full bg-muted/45 p-4 lg:p-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <DashboardPageHeader
          backHref={`${base}/manage`}
          backLabel="Control center"
          slug={access.invitation.slug}
          title="Tables, souvenirs & gifts"
          description="Private event-day logs only you can see. Guests, the live invitation, and the check-in desk never show seating, souvenirs, or gifts."
          actions={
            <>
              <a href={`${base}/logs/export?kind=seating`} className={EXPORT_BUTTON}>
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                Seating & souvenirs CSV
              </a>
              <a href={`${base}/logs/export?kind=gifts`} className={EXPORT_BUTTON}>
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                Gifts CSV
              </a>
            </>
          }
        />

        {notice && <DashboardNotice tone="yes">{notice}</DashboardNotice>}
        {error && <DashboardNotice tone="no">{error}</DashboardNotice>}

        <DashboardMetricStrip
          items={[
            { label: 'Guests seated', value: `${totals.seated} / ${totals.guests}` },
            { label: 'Souvenirs given', value: `${totals.souvenirs} / ${totals.guests}` },
            { label: 'Gifts logged', value: totals.gifts },
            { label: 'Amount logged', value: totals.noted ? rupiah(totals.amount) : null },
          ]}
        />

        <TablesSection invitationId={id} tables={tableUse(logs.tables, logs.guests)} planPending={planPending} />
        <GuestsSection invitationId={id} guests={logs.guests} tables={logs.tables} focus={parseId(q.guest ?? '')} />
        <GiftsSection
          invitationId={id}
          gifts={logs.gifts}
          guests={logs.guests}
          sides={{ applies: familySidesApply(access.invitation.eventType), labels: sideLabels(access.invitation.config), order: sideOrder(access.invitation.config) }}
        />
      </div>
    </section>
  );
}
