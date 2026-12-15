import { notFound, redirect } from 'next/navigation';
import { DashboardNotice, DashboardPageHeader } from '@/components/dashboard/dashboard-primitives';
import { GuestImport } from '@/components/dashboard/guest-import';
import { getUser } from '@/lib/db/queries';
import { isFlagOn } from '@/lib/flags';
import { importErrorMessage } from '@/lib/invitation/import-messages';
import { accessFor } from '@/lib/invitation/members-db';
import { ROSTER_LIMITS } from '@/lib/invitation/roster-rules';
import { commitGuestImport, previewGuestImport } from './actions';

export const dynamic = 'force-dynamic';

export default async function GuestImportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  if (!isFlagOn('GUEST_IMPORT')) notFound();
  const user = await getUser();
  if (!user || user.role === 'ADMIN') redirect('/sign-in');
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  // G-044 (D-057): the owner or a co-host (`guests`).
  const access = await accessFor(user.id, id, 'guests');
  if (!access) notFound();
  const invitation = access.invitation;
  const error = importErrorMessage((await searchParams).error);

  return (
    <section className="min-h-full bg-muted/45 p-4 lg:p-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <DashboardPageHeader
          backHref={`/dashboard/invitations/${id}/guests`}
          backLabel="Guests, RSVP & check-in"
          slug={invitation.slug}
          title="Import guests"
          description={`Paste rows from Excel or Google Sheets, or pick a CSV file with name, WhatsApp number, category, and guest count (any column order if you include a header row). The preview flags invalid numbers and duplicates before anything is saved, and you can undo the import afterwards. Up to ${ROSTER_LIMITS.maxImportRows.toLocaleString('en-GB')} rows per import and ${ROSTER_LIMITS.maxGuests.toLocaleString('en-GB')} guests per invitation.`}
        />
        {error && <DashboardNotice tone="no">{error}</DashboardNotice>}
        <GuestImport invitationId={id} preview={previewGuestImport} commit={commitGuestImport} />
      </div>
    </section>
  );
}
