import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';
import { db } from '@/lib/db/drizzle';
import { getUser } from '@/lib/db/queries';
import { guests, invitations } from '@/lib/db/schema';
import { normalizeStoredConfig } from '@/lib/invitation/content-read';
import { guestsEntry, rosterHref } from '@/lib/invitation/guests-chooser';
import { invitationDisplayName } from '@/lib/invitation/headline';
import { manageLifecycle, type ManageLifecycle } from '@/lib/invitation/manage-panel';
import { rsvpSummary } from '@/lib/invitation/rsvp-rules';
import { getLocale } from '@/lib/locale-server';

export const dynamic = 'force-dynamic';

/** The state pill, in the colours the Manage Center's header gives the same three states. */
const LIFECYCLE_BADGE: Record<ManageLifecycle, { label: string; style: string }> = {
  draft: { label: 'Draft', style: 'bg-amber-50 text-amber-700' },
  live: { label: 'Live', style: 'bg-emerald-50 text-emerald-700' },
  expired: { label: 'Expired', style: 'bg-slate-100 text-slate-600' },
};

/**
 * Step B.15, part 3 (D-098): a thin chooser into the per-invitation roster. Guests are added, marked as sent and
 * followed up in one place, `/dashboard/invitations/[id]/guests`; this address only leads there. One invitation goes
 * straight to its roster, an old `?invitation=<id>` link lands on that roster, several are a choice with each one's
 * counts (`lib/invitation/guests-chooser.ts`). The page writes nothing and reads no guest's name or number.
 */
export default async function CustomerGuests({ searchParams }: { searchParams: Promise<{ invitation?: string; q?: string; rsvp?: string }> }) {
  const user = await getUser();
  if (!user) redirect('/sign-in');
  if (user.role === 'ADMIN') redirect(getPrivateAdminPath() ?? '/sign-in');
  const en = (await getLocale()) === 'en';
  const query = await searchParams;
  // B-031: a deleted invitation's guest list is gone with it (restore it from the invitations page first).
  const invites = await db
    .select({ id: invitations.id, slug: invitations.slug, eventType: invitations.eventType, config: invitations.config, status: invitations.status, expiresAt: invitations.expiresAt })
    .from(invitations)
    .where(and(eq(invitations.userId, user.id), isNull(invitations.deletedAt)))
    .orderBy(desc(invitations.createdAt));

  const entry = guestsEntry(invites.map((inv) => inv.id), query);
  if (entry.kind === 'roster') redirect(entry.href);

  // Counts only: the four columns they need, so no guest's name or number is loaded for a page that shows neither.
  const counted = entry.kind === 'choose'
    ? await db
        .select({ invitationId: guests.invitationId, rsvpStatus: guests.rsvpStatus, attendingCount: guests.attendingCount, sentAt: guests.sentAt })
        .from(guests)
        .where(inArray(guests.invitationId, invites.map((inv) => inv.id)))
    : [];
  const byInvitation = new Map<number, typeof counted>();
  for (const row of counted) {
    const list = byInvitation.get(row.invitationId);
    if (list) list.push(row);
    else byInvitation.set(row.invitationId, [row]);
  }
  const now = new Date();

  return (
    <section className="min-h-full bg-slate-50/70 p-4 lg:p-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <header>
          <p className="text-sm font-semibold text-brand-600">{en ? 'Guest management' : 'Manajemen tamu'}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{en ? 'Guests & RSVP' : 'Tamu & RSVP'}</h1>
          <p className="mt-2 text-pretty text-sm leading-relaxed text-slate-500">
            {entry.kind === 'empty'
              ? en ? 'Every invitation has its own guest list. Yours will appear here.' : 'Setiap undangan punya daftar tamunya sendiri. Daftar tamumu akan muncul di sini.'
              : en ? 'Every invitation has its own guest list. Choose the one you want to manage.' : 'Setiap undangan punya daftar tamunya sendiri. Pilih undangan yang ingin dikelola.'}
          </p>
        </header>

        {entry.kind === 'empty' ? (
          <div className="rounded-xl border border-dashed bg-white p-10 text-center">
            <p className="text-sm leading-relaxed text-slate-500">{en ? 'Create an invitation first; its guest list comes with it.' : 'Buat undangan terlebih dahulu; daftar tamunya ikut dibuat.'}</p>
            <Link href="/dashboard/templates" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-brand-600 px-4 text-sm font-bold text-white hover:bg-brand-700">
              {en ? 'Choose a template' : 'Pilih template'}
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {invites.map((inv) => {
              const rows = byInvitation.get(inv.id) ?? [];
              const summary = rsvpSummary(rows);
              const sent = rows.reduce((count, row) => count + (row.sentAt ? 1 : 0), 0);
              const people = en ? `${summary.seats} ${summary.seats === 1 ? 'person' : 'people'}` : `${summary.seats} orang`;
              const seatsHint = summary.seatsUnknown ? `${people} · ${summary.seatsUnknown} ${en ? 'without a count' : 'tanpa jumlah'}` : people;
              const counts: [label: string, value: number, hint?: string][] = [
                [en ? 'Total guests' : 'Total tamu', summary.total],
                [en ? 'Attending' : 'Hadir', summary.counts.CONFIRMED, summary.counts.CONFIRMED ? seatsHint : undefined],
                [en ? 'Maybe' : 'Mungkin', summary.counts.MAYBE],
                [en ? 'No reply yet' : 'Belum menjawab', summary.counts.PENDING],
                [en ? 'Sent' : 'Terkirim', sent],
              ];
              const badge = LIFECYCLE_BADGE[manageLifecycle(inv, now)];
              // The names the invitation carries; without any, its address is the title, so two cards never read the same.
              const name = invitationDisplayName(inv.eventType, normalizeStoredConfig(inv.config ?? {}).config, '');
              return (
                <li key={inv.id}>
                  <Link
                    href={rosterHref(inv.id)}
                    className="group block rounded-xl border bg-white p-5 shadow-sm transition hover:border-brand-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium capitalize text-slate-500">{inv.eventType}</p>
                        <h2 className="mt-0.5 truncate text-base font-bold text-slate-900">{name || `/${inv.slug}`}</h2>
                        {name && <p className="mt-0.5 truncate font-mono text-xs text-slate-500">/{inv.slug}</p>}
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge.style}`}>{badge.label}</span>
                    </div>
                    <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-5">
                      {counts.map(([label, value, hint]) => (
                        <div key={label}>
                          <dt className="text-xs text-slate-500">{label}</dt>
                          <dd className="mt-0.5 text-lg font-bold text-slate-900">
                            {value}
                            {hint && <span className="block text-xs font-normal text-slate-500">{hint}</span>}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                      {en ? 'Open guest list' : 'Buka daftar tamu'}
                      <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden />
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
