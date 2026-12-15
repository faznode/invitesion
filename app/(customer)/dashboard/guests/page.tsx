import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  DashboardEmptyState,
  DashboardPageHeader,
  DashboardStatusBadge,
  type DashboardTone,
} from '@/components/dashboard/dashboard-primitives';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';
import { db } from '@/lib/db/drizzle';
import { getUser } from '@/lib/db/queries';
import { guests, invitations } from '@/lib/db/schema';
import { normalizeStoredConfig } from '@/lib/invitation/content-read';
import { guestsEntry, rosterHref } from '@/lib/invitation/guests-chooser';
import { invitationDisplayName } from '@/lib/invitation/headline';
import { manageLifecycle, type ManageLifecycle } from '@/lib/invitation/manage-panel';
import { rsvpSummary } from '@/lib/invitation/rsvp-rules';
import { replyStanding } from '@/lib/invitation/rsvp-standing';

export const dynamic = 'force-dynamic';

/** The state pill, mapped onto semantic platform tokens for the three invitation states. */
const LIFECYCLE_BADGE: Record<ManageLifecycle, { label: string; tone: DashboardTone }> = {
  draft: { label: 'Draft', tone: 'maybe' },
  live: { label: 'Live', tone: 'yes' },
  expired: { label: 'Expired', tone: 'neutral' },
};

/**
 * Step B.15, part 3 (D-098): a thin chooser into the per-invitation roster. Guests are added, marked as sent and
 * followed up in one place, `/dashboard/invitations/[id]/guests`; this address only leads there. One invitation goes
 * straight to its roster, an old `?invitation=<id>` link lands on that roster, several are a choice with each one's
 * counts (`lib/invitation/guests-chooser.ts`). The page writes nothing and reads no guest's name or number.
 */
export default async function CustomerGuests({
  searchParams,
}: {
  searchParams: Promise<{ invitation?: string; q?: string; rsvp?: string }>;
}) {
  const user = await getUser();
  if (!user) redirect('/sign-in');
  if (user.role === 'ADMIN') redirect(getPrivateAdminPath() ?? '/sign-in');
  const query = await searchParams;
  // B-031: a deleted invitation's guest list is gone with it (restore it from the invitations page first).
  const invites = await db
    .select({
      id: invitations.id,
      slug: invitations.slug,
      eventType: invitations.eventType,
      config: invitations.config,
      status: invitations.status,
      expiresAt: invitations.expiresAt,
    })
    .from(invitations)
    .where(and(eq(invitations.userId, user.id), isNull(invitations.deletedAt)))
    .orderBy(desc(invitations.createdAt));

  const entry = guestsEntry(invites.map((inv) => inv.id), query);
  if (entry.kind === 'roster') redirect(entry.href);

  // Counts only: the five columns they need, so no guest's name or number is loaded for a page that shows neither.
  const counted =
    entry.kind === 'choose'
      ? await db
          .select({ invitationId: guests.invitationId, rsvpStatus: guests.rsvpStatus, attendingCount: guests.attendingCount, sentAt: guests.sentAt, rsvpWaiting: guests.rsvpWaiting })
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
    <section className="min-h-full bg-muted/45 p-4 lg:p-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <DashboardPageHeader
          title="Guests & RSVP"
          description={
            entry.kind === 'empty'
              ? 'Each invitation comes with its own guest list. Yours will show up here once you start one.'
              : 'Each invitation keeps its own guest list. Pick the one you want to open.'
          }
        />

        {entry.kind === 'empty' ? (
          <DashboardEmptyState
            title="No guest lists yet"
            description="Start an invitation first and its guest list will be ready right alongside it."
            action={
              <Link
                href="/dashboard/templates"
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
              >
                Choose a template
              </Link>
            }
          />
        ) : (
          <ul className="flex flex-col gap-4">
            {invites.map((inv) => {
              const rows = byInvitation.get(inv.id) ?? [];
              const summary = rsvpSummary(rows);
              const standing = replyStanding(rows);
              const sent = rows.reduce((count, row) => count + (row.sentAt ? 1 : 0), 0);
              const people = `${summary.seats} ${summary.seats === 1 ? 'person' : 'people'}`;
              const seatsHint = summary.seatsUnknown ? `${people}, ${summary.seatsUnknown} without a count` : people;
              const counts: [label: string, value: number, hint?: string][] = [
                ['Total guests', summary.total],
                ['Confirmed', summary.counts.CONFIRMED, summary.counts.CONFIRMED ? seatsHint : undefined],
                ['Maybe', summary.counts.MAYBE],
                // Step E.4, slice 4: a waiting party has answered; it is counted on its own, and only where one waits.
                ['No reply yet', standing.noReply],
                ...(standing.waiting > 0 ? [['Waiting for a seat', standing.waiting] as [string, number]] : []),
                ['Sent', sent],
              ];
              const badge = LIFECYCLE_BADGE[manageLifecycle(inv, now)];
              // The names the invitation carries; without any, its address is the title, so two cards never read the same.
              const name = invitationDisplayName(inv.eventType, normalizeStoredConfig(inv.config ?? {}).config, '');
              const countCols =
                counts.length === 6 ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6' : 'grid-cols-2 sm:grid-cols-5';
              return (
                <li key={inv.id}>
                  <Link
                    href={rosterHref(inv.id)}
                    className="group block rounded-xl border border-border bg-card p-5 transition-[border-color,background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/25 hover:bg-muted/25 active:scale-[0.995] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-medium capitalize text-muted-foreground">{inv.eventType}</span>
                          {name && (
                            <span className="truncate rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                              /{inv.slug}
                            </span>
                          )}
                        </div>
                        <h2
                          dir="auto"
                          className="text-base font-semibold text-foreground [overflow-wrap:anywhere]"
                        >
                          {name || `/${inv.slug}`}
                        </h2>
                      </div>
                      <DashboardStatusBadge tone={badge.tone}>{badge.label}</DashboardStatusBadge>
                    </div>

                    <dl className={`mt-4 grid gap-px overflow-hidden rounded-lg border border-border bg-border ${countCols}`}>
                      {counts.map(([label, value, hint]) => (
                        <div key={label} className="min-w-0 bg-card p-3">
                          <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                          <dd className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                            {value}
                            {hint && (
                              <span className="mt-0.5 block text-xs font-normal leading-4 text-muted-foreground">
                                {hint}
                              </span>
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>

                    <div className="mt-4 flex min-h-11 items-center justify-between border-t border-border pt-3 text-sm font-semibold text-foreground">
                      <span>Open guest list</span>
                      <ChevronRight
                        className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-[var(--ease-out-soft)] group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none motion-reduce:transform-none"
                        aria-hidden="true"
                      />
                    </div>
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
