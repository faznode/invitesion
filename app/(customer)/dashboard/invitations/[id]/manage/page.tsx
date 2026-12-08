import { and, eq, isNull } from 'drizzle-orm';
import { notFound, redirect } from 'next/navigation';
import { getPrivateAdminPath } from '@/lib/auth/admin-access';
import { db } from '@/lib/db/drizzle';
import { getUser } from '@/lib/db/queries';
import { invitations } from '@/lib/db/schema';
import { isFlagOn } from '@/lib/flags';
import { loadContentState } from '@/lib/invitation/content';
import { normalizeStoredConfig } from '@/lib/invitation/content-read';
import { manageLifecycle } from '@/lib/invitation/manage-panel';
import { ManageCenter } from './manage-center';

export const dynamic = 'force-dynamic';

export default async function InvitationManagePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ module?: string }>;
}) {
  const user = await getUser();
  if (!user) redirect('/sign-in');
  if (user.role === 'ADMIN') redirect(getPrivateAdminPath() ?? '/sign-in');

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [row] = await db
    .select({ id: invitations.id, slug: invitations.slug, status: invitations.status, expiresAt: invitations.expiresAt })
    .from(invitations)
    .where(and(eq(invitations.id, id), eq(invitations.userId, user.id), isNull(invitations.deletedAt)))
    .limit(1);
  if (!row) notFound();

  // B.15 (B-035): the config and its version from one statement, so a panel's save is checked against the version of
  // exactly the config the panel shows.
  const invitation = await loadContentState(id, user.id);
  if (!invitation) notFound();

  const { module } = await searchParams;
  // The guest page's lenient read (S18-Q4): one section that fails today's rules no longer empties the whole editor.
  const { config } = normalizeStoredConfig(invitation.config ?? {});
  // B.15, part 2: the header's state from the stored status and the active-period rule, read once per request; the
  // three launch flags are the ones the Cards, History and Kenangan pages answer not found without.
  return <ManageCenter invitationId={row.id} slug={row.slug} module={module} config={config} version={invitation.version} lifecycle={manageLifecycle(row, new Date())} guestPassOn={isFlagOn('GUEST_PASS')} teamOn={isFlagOn('TEAM_ACCESS')} hostLogsOn={isFlagOn('HOST_LOGS')} cardExportOn={isFlagOn('CARD_EXPORT')} versionHistoryOn={isFlagOn('VERSION_HISTORY')} postEventMemoryOn={isFlagOn('POST_EVENT_MEMORY')} />;
}
