import type { Metadata } from 'next';
import { asc, eq } from 'drizzle-orm';
import { notFound, redirect } from 'next/navigation';
import { DashboardPageHeader, DashboardSurface } from '@/components/dashboard/dashboard-primitives';
import { db } from '@/lib/db/drizzle';
import { getUser } from '@/lib/db/queries';
import { guests } from '@/lib/db/schema';
import { metadataBehindFlag } from '@/lib/flag-metadata';
import { isFlagOn } from '@/lib/flags';
import { loadEditorContent } from '@/lib/invitation/content';
import { passCheckInEnabled, passLookupKey, passManualAllowed, passSigningSecret } from '@/lib/invitation/guest-pass';
import { can } from '@/lib/invitation/members';
import { accessFor } from '@/lib/invitation/members-db';
import { ModuleConfigPanel } from '../manage/module-config-panel';
import { CheckinScanner, type RosterEntry } from './checkin-scanner';

export const dynamic = 'force-dynamic';

// AR-74: the page answers not found while GUEST_PASS is off, and then it names no title either.
export function generateMetadata(): Metadata {
  return metadataBehindFlag('GUEST_PASS', { title: 'Check-in desk', robots: { index: false, follow: false } });
}

/**
 * B-024 (D-056): the host's scanner. The page hands the scanner each guest's display name under a one-way key of the
 * pass id (never the pass id), so a scan can be named while the signal is gone; writes go only through the check-in
 * route and the manual action. Flag off: 404. G-044 (D-057): the owner, a co-host or an usher (`checkin`); an usher
 * sees names only (no phone, RSVP or wish), and their way back is the dashboard, since the guest list is not theirs.
 */
export default async function CheckinPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user || user.role === 'ADMIN') redirect('/sign-in');
  const id = Number((await params).id);
  if (!Number.isInteger(id) || !isFlagOn('GUEST_PASS')) notFound();
  const access = await accessFor(user.id, id, 'checkin');
  if (!access) notFound();
  const invitation = access.invitation;
  const back = can(access.role, 'guests')
    ? { href: `/dashboard/invitations/${id}/guests`, label: 'Guests, RSVP & check-in' }
    : { href: '/dashboard', label: 'Dashboard' };

  const enabled = passCheckInEnabled(invitation.config);
  // AR-46 (B.15): the switch is on this page, where its absence is reported; the link this replaced led to the Manage
  // Center, whose check-in card led back here. Only the owner's content state carries the version a save is checked
  // against, so a co-host or an usher is still told to ask the owner.
  const optIn = access.role === 'owner' && !enabled ? await loadEditorContent(id, user.id) : null;
  const rows = enabled
    ? await db
        .select({ id: guests.id, name: guests.name, passId: guests.passId, checkedInAt: guests.checkedInAt })
        .from(guests)
        .where(eq(guests.invitationId, id))
        .orderBy(asc(guests.name))
    : [];
  const roster: RosterEntry[] = rows.map((row) => ({
    id: row.id,
    name: row.name,
    key: passLookupKey(row.passId),
    checkedInAt: row.checkedInAt ? row.checkedInAt.toISOString() : null,
  }));

  return (
    <section className="min-h-full bg-muted/45 p-4 lg:p-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <DashboardPageHeader
          backHref={back.href}
          backLabel={back.label}
          slug={invitation.slug}
          title="Check-in desk"
          description="Scan a guest's QR pass or search by name if the code won't read."
        />

        {!enabled ? (
          <DashboardSurface className="flex flex-col gap-3 p-5">
            <h2 className="text-base font-semibold text-foreground">QR passes are turned off</h2>
            {access.role === 'owner' ? (
              <>
                <p className="text-sm leading-6 text-muted-foreground">
                  Turn on check-in for this invitation so every guest gets a QR pass on their personal link.
                </p>
                {optIn ? (
                  <ModuleConfigPanel invitationId={id} module="check-in" initial={optIn.config} version={optIn.version} guestPassOn reloadAfterSave />
                ) : (
                  <a
                    href={`/dashboard/invitations/${id}/manage?module=check-in`}
                    className="inline-flex min-h-11 w-fit items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                  >
                    Open check-in settings
                  </a>
                )}
              </>
            ) : (
              <p className="text-sm leading-6 text-muted-foreground">
                Ask the invitation owner to turn on check-in in the invitation settings.
              </p>
            )}
          </DashboardSurface>
        ) : (
          <CheckinScanner
            invitationId={id}
            roster={roster}
            manual={passManualAllowed(invitation.config)}
            passesShown={passSigningSecret() !== null}
          />
        )}
      </div>
    </section>
  );
}
