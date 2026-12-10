import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getUser } from '@/lib/db/queries';
import { metadataBehindFlag } from '@/lib/flag-metadata';
import { isFlagOn } from '@/lib/flags';
import { staffJoinPreview } from '@/lib/workspace/workspace-db';
import { JoinMessage, JoinShell } from '../../join-shell';
import { acceptStaffJoin, beginStaffJoin } from '../actions';
import { STAFF_JOIN_REFUSALS, StaffRoleSummary } from '../staff-role';

export const dynamic = 'force-dynamic';

// The path carries the link's secret: never indexed, never sent on as a referrer.
// AR-74: the page answers not found while WORKSPACES is off, and then it names no title either.
export function generateMetadata(): Metadata {
  return metadataBehindFlag('WORKSPACES', {
    title: 'Join a workspace',
    robots: { index: false, follow: false },
    referrer: 'no-referrer',
  });
}

/**
 * G-052 (D-067): a workspace staff link. It shows the workspace and the role, and accepts only on a POST: signed in,
 * here; signed out, after sign-in or sign-up through `/join/workspace/accept`. A link that cannot be accepted says so
 * without saying why. Flag off: 404.
 */
export default async function StaffLinkPage({ params }: { params: Promise<{ token: string }> }) {
  if (!isFlagOn('WORKSPACES')) notFound();
  const { token } = await params;
  const user = await getUser();
  if (user?.role === 'ADMIN') {
    return (
      <JoinShell>
        <JoinMessage {...STAFF_JOIN_REFUSALS.admin} cta={{ href: '/', label: 'Go to the homepage' }} />
      </JoinShell>
    );
  }
  const preview = await staffJoinPreview(token, user?.id ?? null);

  if (preview.state === 'invalid') {
    return (
      <JoinShell>
        <JoinMessage {...STAFF_JOIN_REFUSALS.invalid} cta={user ? undefined : { href: '/', label: 'Go to the homepage' }} />
      </JoinShell>
    );
  }
  if (preview.state === 'already') {
    return (
      <JoinShell>
        <JoinMessage
          title="You have already joined"
          body={`This account is already staff of the workspace ${preview.workspaceName}.`}
          cta={{ href: '/dashboard/workspace', label: 'Open the workspace' }}
        />
      </JoinShell>
    );
  }

  return (
    <JoinShell>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-primary">Staff invitation</p>
        <h1 className="text-balance font-serif text-4xl leading-tight text-foreground">You are invited to join</h1>
        <p className="text-pretty leading-relaxed text-muted-foreground">
          The owner of this workspace is asking for your help with their clients’ invitations. Once you join, the owner sees the name and email of your account,
          and can remove your access at any time.
        </p>
      </div>
      <StaffRoleSummary role={preview.role} workspaceName={preview.workspaceName} />
      {user ? (
        <form action={acceptStaffJoin}>
          <input type="hidden" name="token" value={token} />
          <button className="w-full rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90 sm:w-fit">
            Accept and join
          </button>
        </form>
      ) : (
        <form action={beginStaffJoin} className="flex flex-col gap-3">
          <input type="hidden" name="token" value={token} />
          <button className="w-full rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90 sm:w-fit">
            Sign in to join
          </button>
          <p className="text-sm leading-relaxed text-muted-foreground">No account yet? You can sign up in the next step.</p>
        </form>
      )}
    </JoinShell>
  );
}
