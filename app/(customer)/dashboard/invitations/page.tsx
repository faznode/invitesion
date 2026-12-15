import { and, desc, eq, isNull } from 'drizzle-orm';
import Link from 'next/link';
import { ClipboardList, ExternalLink, FileText, Palette, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { redirect } from 'next/navigation';
import {
  DashboardEmptyState,
  DashboardNotice,
  DashboardStatusBadge,
  DashboardSurface,
  type DashboardTone,
} from '@/components/dashboard/dashboard-primitives';
import { getUser } from '@/lib/db/queries';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';
import { db } from '@/lib/db/drizzle';
import { invitations } from '@/lib/db/schema';
import { invitationStatusLabel } from '@/lib/i18n';
import { deletionWindowDays } from '@/lib/invitation/deletion-db';
import { invitationPath } from '@/lib/invitation/public-url';
import { publishBlockers } from '@/lib/invitation/publish-rules';
import { paidInvitationIds } from '@/lib/payment/service';
import { deleteInvitation, publish, restoreInvitation, unpublish } from './actions';

export const dynamic = 'force-dynamic';

type Search = { published?: string; unpublished?: string; deleted?: string; restored?: string; error?: string; why?: string };

const STATUS_TONE: Record<string, DashboardTone> = {
  DRAFT: 'maybe',
  PUBLISHED: 'yes',
  EXPIRED: 'neutral',
};
const toneOf = (status: string): DashboardTone => STATUS_TONE[status] ?? 'neutral';

export default async function CustomerInvitations({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const user = await getUser();
  if (!user) redirect('/sign-in');
  if (user.role === 'ADMIN') redirect(getPrivateAdminPath() ?? '/sign-in');

  const feedback = await searchParams;

  // B-031: a purged invitation is a tombstone with nothing left to show or restore, so it leaves the list; one in its
  // deletion window stays, with its restore.
  const rows = await db
    .select()
    .from(invitations)
    .where(and(eq(invitations.userId, user.id), isNull(invitations.purgedAt)))
    .orderBy(desc(invitations.createdAt));
  const windowDays = deletionWindowDays();

  // Which invitations have been paid for, resolved in one query rather than one
  // per card. Publishing is the thing the customer buys, so this decides whether
  // a card offers "publish" or "activate".
  const paidIds = await paidInvitationIds(user.id);
  const cards = rows.map((row) => ({ row, paid: row.id !== null && paidIds.has(row.id) }));

  return (
    <section className="min-h-full bg-muted p-4 lg:p-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1 space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight text-foreground text-balance sm:text-2xl">
              My invitations
            </h1>
            <p className="max-w-3xl text-sm leading-6 text-muted-foreground text-pretty">
              Manage your digital invitations and event prep side by side.
            </p>
          </div>
          <Link
            href="/dashboard/templates"
            className="inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            Build an event
          </Link>
        </header>

        <Feedback feedback={feedback} />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ row: r, paid }) => {
            if (r.deletedAt && r.purgeAfter) {
              return <DeletedCard key={r.id} id={r.id} slug={r.slug} eventType={r.eventType} purgeAfter={r.purgeAfter} />;
            }
            const isPublished = r.status === 'PUBLISHED';
            // Evaluated before the customer clicks, so a disabled button always
            // explains itself instead of failing only on submit.
            const blockers = isPublished ? [] : publishBlockers(r.eventType, r.config);

            return (
              <DashboardSurface key={r.id} as="article" className="flex flex-col p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-medium capitalize text-muted-foreground">
                    <FileText className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    {r.eventType}
                  </span>
                  <DashboardStatusBadge tone={toneOf(r.status)}>
                    {invitationStatusLabel(r.status)}
                  </DashboardStatusBadge>
                </div>

                <h2 className="mt-4 truncate font-mono text-base font-semibold text-foreground [overflow-wrap:anywhere]">
                  /{r.slug}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Created {r.createdAt.toLocaleDateString('en-GB')}
                </p>

                {isPublished && r.expiresAt && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Active until {r.expiresAt.toLocaleDateString('en-GB')}
                  </p>
                )}

                <div className="mt-auto grid gap-2 pt-5">
                  <Link
                    href={`/dashboard/invitations/${r.id}/manage`}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                  >
                    Open control center
                  </Link>

                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href={`/dashboard/invitations/${r.id}/edit`}
                      className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                    >
                      Edit invitation
                    </Link>
                    <Link
                      href={`/dashboard/invitations/${r.id}/planner`}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-muted/60 px-3 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                    >
                      <ClipboardList className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      Planner
                    </Link>
                  </div>

                  <PublishControl
                    id={r.id}
                    slug={r.slug}
                    isPublished={isPublished}
                    paid={paid}
                    blockers={blockers}
                  />

                  {windowDays !== null && <DeleteControl id={r.id} windowDays={windowDays} />}
                </div>
              </DashboardSurface>
            );
          })}

          {!rows.length && (
            <div className="col-span-full">
              <DashboardEmptyState
                title="No invitations yet."
                description="Pick a theme to start your first draft. You can edit everything before you share it."
                action={
                  <Link
                    href="/dashboard/templates"
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                  >
                    <Palette className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Choose a theme
                  </Link>
                }
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function PublishControl({
  id,
  slug,
  isPublished,
  paid,
  blockers,
}: {
  id: number;
  slug: string;
  isPublished: boolean;
  paid: boolean;
  blockers: string[];
}) {
  if (isPublished) {
    return (
      <div className="mt-1 grid gap-2 border-t border-border pt-3">
        <a
          href={invitationPath(slug)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-yes/25 bg-mint/45 px-3 text-xs font-semibold text-yes transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-mint/70 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
        >
          <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          View live page
        </a>
        <form action={unpublish}>
          <input type="hidden" name="invitationId" value={id} />
          <button
            type="submit"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-border bg-card px-3 text-xs font-semibold text-muted-foreground transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted hover:text-foreground active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
          >
            Unpublish
          </button>
        </form>
      </div>
    );
  }

  if (blockers.length) {
    return (
      <div className="mt-1 border-t border-border pt-3">
        <button
          type="button"
          disabled
          className="inline-flex min-h-11 w-full cursor-not-allowed items-center justify-center rounded-lg border border-border bg-muted px-3 text-xs font-semibold text-muted-foreground opacity-70"
        >
          Publish
        </button>
        <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-5 text-maybe">
          {blockers.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      </div>
    );
  }

  // Content is ready but the invitation has not been bought yet. Sending the
  // customer to checkout is more honest than a publish button that redirects
  // there anyway.
  if (!paid) {
    return (
      <div className="mt-1 border-t border-border pt-3">
        <Link
          href={`/dashboard/invitations/${id}/checkout`}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-janur/50 bg-accent px-3 text-xs font-semibold text-accent-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-accent/80 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
        >
          {'Activate & publish'}
        </Link>
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          One-time payment, active for 12 months.
        </p>
      </div>
    );
  }

  return (
    <form action={publish} className="mt-1 border-t border-border pt-3">
      <input type="hidden" name="invitationId" value={id} />
      <button
        type="submit"
        className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
      >
        Publish invitation
      </button>
    </form>
  );
}

/**
 * B-031 (D-063): a deleted invitation in its window. Nothing else is offered (every other page answers 404 until the
 * restore); the date is when the purge may run, so "on or after" stays true however long the job waits.
 */
function DeletedCard({
  id,
  slug,
  eventType,
  purgeAfter,
}: {
  id: number;
  slug: string;
  eventType: string;
  purgeAfter: Date;
}) {
  const date = purgeAfter.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <article className="flex flex-col rounded-xl border border-dashed border-destructive/35 bg-blush/35 p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-xs font-medium capitalize text-muted-foreground">
          <Trash2 className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          {eventType}
        </span>
        <DashboardStatusBadge tone="no">Deleted</DashboardStatusBadge>
      </div>

      <h2 className="mt-4 truncate font-mono text-base font-semibold text-muted-foreground [overflow-wrap:anywhere]">
        /{slug}
      </h2>
      <p className="mt-2 text-pretty text-xs leading-5 text-muted-foreground">
        {`Guests can no longer open this invitation. It will be deleted permanently on or after ${date}; until then you can restore it.`}
      </p>

      <form action={restoreInvitation} className="mt-auto pt-5">
        <input type="hidden" name="invitationId" value={id} />
        <button
          type="submit"
          className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          Restore invitation
        </button>
      </form>
    </article>
  );
}

/**
 * B-031: deletion sits behind a disclosure and a required confirmation (checked again by the action), so it takes two
 * deliberate steps and works without client JavaScript. Shown only while the flag is on and the window is set.
 */
function DeleteControl({ id, windowDays }: { id: number; windowDays: number }) {
  const days = `${windowDays} ${windowDays === 1 ? 'day' : 'days'}`;
  return (
    <details className="mt-1 border-t border-border pt-3">
      <summary className="inline-flex min-h-11 w-full cursor-pointer list-none items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-destructive transition-[background-color,color] duration-150 ease-[var(--ease-out-soft)] hover:bg-blush/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none [&::-webkit-details-marker]:hidden">
        <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        Delete invitation
      </summary>
      <form action={deleteInvitation} className="mt-2 grid gap-3 rounded-lg border border-destructive/30 bg-blush/45 p-3">
        <input type="hidden" name="invitationId" value={id} />
        <p className="text-pretty text-xs leading-5 text-foreground">
          {`Guests lose access at once: the invitation link, personal links and passes stop working, and its photos are no longer served (a copy a guest's browser already saved may still show). You can restore it for ${days}; after that its guests, wishes, statistics, logs, version history and photos are deleted permanently. Payment records are kept.`}
        </p>
        <label className="flex min-h-11 cursor-pointer items-start gap-2.5 text-xs font-medium leading-5 text-foreground">
          <input
            type="checkbox"
            name="confirm" value="yes" required
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          I understand that guests lose access now.
        </label>
        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-destructive px-3 text-xs font-semibold text-destructive-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-destructive/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
        >
          Delete
        </button>
      </form>
    </details>
  );
}

function Feedback({ feedback }: { feedback: Search }) {
  if (feedback.deleted) {
    return (
      <DashboardNotice tone="neutral">
        Invitation deleted. Guests can no longer open it; you can restore it from its card until the date shown.
      </DashboardNotice>
    );
  }
  if (feedback.restored) {
    return (
      <DashboardNotice tone="yes">
        Invitation restored. Its links work again as before.
      </DashboardNotice>
    );
  }
  if (feedback.error === 'purged') {
    return (
      <DashboardNotice tone="no">
        This invitation has already been deleted permanently.
      </DashboardNotice>
    );
  }
  if (feedback.error === 'unconfirmed') {
    return (
      <DashboardNotice tone="maybe" role="alert">
        Tick the confirmation box to delete the invitation.
      </DashboardNotice>
    );
  }
  if (feedback.error === 'deletion-off') {
    return (
      <DashboardNotice tone="maybe" role="alert">
        Deleting invitations is not available yet.
      </DashboardNotice>
    );
  }
  if (feedback.published) {
    return (
      <DashboardNotice tone="yes">
        Invitation published. The guest link is live for 12 months.
      </DashboardNotice>
    );
  }
  if (feedback.unpublished) {
    return (
      <DashboardNotice tone="neutral">
        Invitation is back to draft. Its active period was not reset.
      </DashboardNotice>
    );
  }
  if (feedback.error === 'incomplete') {
    return (
      <DashboardNotice tone="maybe" role="alert">
        {'Cannot publish yet: ' + (feedback.why ?? '')}
      </DashboardNotice>
    );
  }
  if (feedback.error) {
    return (
      <DashboardNotice tone="no">
        That action could not be completed.
      </DashboardNotice>
    );
  }
  return null;
}
