import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getUser } from '@/lib/db/queries';
import { metadataBehindFlag } from '@/lib/flag-metadata';
import { isFlagOn } from '@/lib/flags';
import { joinPreview } from '@/lib/invitation/members-db';
import { acceptJoin, beginJoin } from '../actions';
import { JOIN_REFUSALS, JoinMessage, JoinShell, RoleSummary } from '../join-shell';

export const dynamic = 'force-dynamic';

// The path carries the link's secret: never indexed, never sent on as a referrer.
// AR-74: the page answers not found while TEAM_ACCESS is off, and then it names no title either.
export function generateMetadata(): Metadata {
  return metadataBehindFlag('TEAM_ACCESS', {
    title: 'Join an invitation’s team',
    robots: { index: false, follow: false },
    referrer: 'no-referrer',
  });
}

/**
 * G-044 (D-057): a team join link. It shows the invitation and the role, and accepts only on a POST: signed in, here;
 * signed out, after sign-in or sign-up through `/join/accept`. A link that cannot be accepted says so without saying
 * why (used, revoked, expired or never made look the same). Flag off: 404.
 */
export default async function JoinLinkPage({ params }: { params: Promise<{ token: string }> }) {
  if (!isFlagOn('TEAM_ACCESS')) notFound();
  const { token } = await params;
  const user = await getUser();
  if (user?.role === 'ADMIN') {
    return (
      <JoinShell>
        <JoinMessage {...JOIN_REFUSALS.admin} cta={{ href: '/', label: 'Go to the homepage' }} />
      </JoinShell>
    );
  }
  const preview = await joinPreview(token, user?.id ?? null);

  if (preview.state === 'invalid') {
    return (
      <JoinShell>
        <JoinMessage {...JOIN_REFUSALS.invalid} cta={user ? undefined : { href: '/', label: 'Go to the homepage' }} />
      </JoinShell>
    );
  }
  if (preview.state === 'already') {
    return (
      <JoinShell>
        <JoinMessage title="You have already joined" body={`This account is already on the team of /${preview.slug}. Open the dashboard to get started.`} />
      </JoinShell>
    );
  }

  return (
    <JoinShell>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-primary">Team invitation</p>
        <h1 className="text-balance font-serif text-4xl leading-tight text-foreground">You are invited to join</h1>
        <p className="text-pretty leading-relaxed text-muted-foreground">
          The owner of this invitation is asking for your help. Once you join, the owner sees the name and email of your account, and can remove your access at any time.
        </p>
      </div>
      <RoleSummary role={preview.role} slug={preview.slug} />
      {user ? (
        <form action={acceptJoin}>
          <input type="hidden" name="token" value={token} />
          <button className="w-full rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90 sm:w-fit">
            Accept and join
          </button>
        </form>
      ) : (
        <form action={beginJoin} className="flex flex-col gap-3">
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
