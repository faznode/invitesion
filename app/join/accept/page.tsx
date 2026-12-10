import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getUser } from '@/lib/db/queries';
import { metadataBehindFlag } from '@/lib/flag-metadata';
import { isFlagOn } from '@/lib/flags';
import { joinPreview } from '@/lib/invitation/members-db';
import { acceptJoin } from '../actions';
import { JOIN_REFUSALS, JoinMessage, JoinShell, RoleSummary } from '../join-shell';
import { readJoinToken, SIGN_IN_TO_JOIN } from '../join-session';

export const dynamic = 'force-dynamic';

// AR-74: the page answers not found while TEAM_ACCESS is off, and then it names no title either.
export function generateMetadata(): Metadata {
  return metadataBehindFlag('TEAM_ACCESS', { title: 'Accept a team invitation', robots: { index: false, follow: false } });
}

type Refusal = keyof typeof JOIN_REFUSALS;
const isRefusal = (value: unknown): value is Refusal => typeof value === 'string' && value in JOIN_REFUSALS;

/**
 * G-044 (D-057): where a join link lands after sign-in or sign-up (`/sign-in?redirect_url=/join/accept`). The secret
 * is still the visitor's own `/join` cookie; this page shows the role again and accepts on one more tap (a POST).
 * Refused attempts come back here with their reason. Flag off: 404.
 */
export default async function JoinConfirmPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  if (!isFlagOn('TEAM_ACCESS')) notFound();
  const user = await getUser();
  if (!user) redirect(SIGN_IN_TO_JOIN);
  const { status } = await searchParams;
  const refusal: Refusal | null = user.role === 'ADMIN' ? 'admin' : isRefusal(status) ? status : null;
  if (refusal) {
    return (
      <JoinShell>
        <JoinMessage {...JOIN_REFUSALS[refusal]} />
      </JoinShell>
    );
  }

  const token = await readJoinToken();
  const preview = token ? await joinPreview(token, user.id) : null;
  if (!preview) {
    return (
      <JoinShell>
        <JoinMessage
          title="No team invitation is waiting"
          body="The join link you opened has already been accepted, was opened more than an hour ago, or was opened on another device. Open the link from the invitation’s owner again."
        />
      </JoinShell>
    );
  }
  if (preview.state === 'invalid') {
    return (
      <JoinShell>
        <JoinMessage {...JOIN_REFUSALS.invalid} />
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
        <p className="text-sm font-semibold text-primary">One more step</p>
        <h1 className="text-balance font-serif text-4xl leading-tight text-foreground">Accept this role?</h1>
        <p className="text-pretty leading-relaxed text-muted-foreground">
          You are signed in as {user.email}. The invitation’s owner sees this name and email, and can remove your access at any time.
        </p>
      </div>
      <RoleSummary role={preview.role} slug={preview.slug} />
      <form action={acceptJoin}>
        <button className="w-full rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground hover:bg-primary/90 sm:w-fit">
          Accept and join
        </button>
      </form>
    </JoinShell>
  );
}
