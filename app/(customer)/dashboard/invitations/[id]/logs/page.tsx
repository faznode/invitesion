import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ChevronLeft, Download } from 'lucide-react';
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
  'table-saved': 'Table saved.',
  'table-deleted': 'Table deleted. The guests at that table have no table now.',
  'seat-saved': 'The seat of the guest is saved.',
  'souvenir-given': 'The souvenir is recorded as given.',
  'souvenir-already': 'The souvenir of this guest was already recorded; the first time is kept.',
  'souvenir-cleared': 'The souvenir record is undone.',
  'gift-recorded': 'Gift recorded.',
  'gift-replayed': 'This gift was already recorded; there is no double record.',
  'gift-saved': 'Gift record saved.',
  'gift-deleted': 'Gift record deleted.',
};

const ERRORS: Record<string, string> = {
  'table-invalid': 'A table name is required (at most 60 characters); the capacity is empty or 1–100.',
  'table-duplicate': 'A table with that name already exists.',
  'table-full': 'There are 200 tables already; delete the ones not in use first.',
  'table-notfound': 'That table was not found. It may already have been deleted.',
  'seat-invalid': 'Choose a table from the list; a seat label has at most 20 characters.',
  'guest-notfound': 'That guest or table was not found on this invitation.',
  'gift-invalid': 'Check the gift fields: a kind is required, the amount is rupiah digits only, a note has at most 300 characters.',
  'gift-giver': 'Choose a guest or write the name of the giver.',
  'gift-key-reused': 'This form was already used for another gift. Reload the page, then record it again.',
  'gift-full': 'This invitation already has 5,000 gift records.',
  'gift-notfound': 'That gift record or guest was not found on this invitation.',
  'gift-side': 'A family side can be chosen on a wedding invitation only.',
};

/**
 * G-045 (D-058): the owner's day-of logs: seating tables and each guest's table and seat, souvenirs handed out, and a
 * private gift log, with CSV exports. Owner only (`manage`); flag off: 404. Nothing here reaches a guest page, a public
 * payload or the check-in desk.
 */
function importNotice(added: string | undefined): string {
  const count = parseId(added ?? '');
  return count ? `${count} tables copied from the seating plan.` : 'Every table of the seating plan is already on the list.';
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
    <section className="min-h-full bg-slate-50 p-4 lg:p-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <header className="flex flex-col gap-2">
          <Link href={`${base}/manage`} className="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-slate-600">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Control center
          </Link>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">/{access.invitation.slug}</p>
          <h1 className="text-balance text-2xl font-bold text-slate-950">Tables, souvenirs & gifts</h1>
          <p className="text-pretty text-sm leading-6 text-slate-600">
            Records of the event day that only you see. Guests, the invitation page and the check-in desk never show tables, souvenirs or gifts.
          </p>
        </header>

        {notice && (
          <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            {error}
          </p>
        )}

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Guests with a table', `${totals.seated} / ${totals.guests}`],
            ['Souvenirs given', `${totals.souvenirs} / ${totals.guests}`],
            ['Gift records', String(totals.gifts)],
            ['Amount recorded', totals.noted ? rupiah(totals.amount) : '—'],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col gap-1 rounded-xl border bg-white p-4">
              <dt className="text-xs font-semibold text-slate-600">{label}</dt>
              <dd className="text-lg font-bold text-slate-950">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="flex flex-wrap gap-2">
          <a href={`${base}/logs/export?kind=seating`} className="inline-flex min-h-11 items-center gap-2 rounded-lg border bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50">
            <Download className="h-4 w-4" aria-hidden="true" />
            Download tables & souvenirs (CSV)
          </a>
          <a href={`${base}/logs/export?kind=gifts`} className="inline-flex min-h-11 items-center gap-2 rounded-lg border bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50">
            <Download className="h-4 w-4" aria-hidden="true" />
            Download gift records (CSV)
          </a>
        </div>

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
