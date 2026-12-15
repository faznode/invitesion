import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { UserRound } from 'lucide-react';
import { ConfirmActionForm } from '@/components/dashboard/confirm-action-form';
import {
  DashboardEmptyState,
  DashboardNotice,
  DashboardPageHeader,
  DashboardStatusBadge,
  DashboardSurface,
  type DashboardTone,
} from '@/components/dashboard/dashboard-primitives';
import { getUser } from '@/lib/db/queries';
import { metadataBehindFlag } from '@/lib/flag-metadata';
import { isFlagOn } from '@/lib/flags';
import { ROLE_COPY, type TeamRowState } from '@/lib/invitation/members';
import { accessFor, teamOf, type TeamRow } from '@/lib/invitation/members-db';
import { revokeTeamMember } from './actions';
import { TeamInvite } from './team-invite';

export const dynamic = 'force-dynamic';

// AR-74: the page answers not found while TEAM_ACCESS is off, and then it names no title either.
export function generateMetadata(): Metadata {
  return metadataBehindFlag('TEAM_ACCESS', { title: 'Team & ushers', robots: { index: false, follow: false } });
}

const STATE_STYLE: Record<TeamRowState, { label: string; tone: DashboardTone }> = {
  active: { label: 'Active', tone: 'yes' },
  pending: { label: 'Pending', tone: 'maybe' },
  expired: { label: 'Expired', tone: 'neutral' },
};

const when = (at: Date) =>
  at.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

/**
 * G-044 (D-057): the owner's team page. Join links for co-hosts and ushers, who accepted each one, and revocation.
 * Owner only (`manage`); flag off: 404.
 */
export default async function TeamPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ revoked?: string; error?: string }>;
}) {
  const user = await getUser();
  if (!user || user.role === 'ADMIN') redirect('/sign-in');
  if (!isFlagOn('TEAM_ACCESS')) notFound();
  const id = Number((await params).id);
  const access = await accessFor(user.id, id, 'manage');
  if (!access) notFound();
  const [team, q] = await Promise.all([teamOf(id), searchParams]);

  return (
    <section className="min-h-full bg-muted/45 p-4 lg:p-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <DashboardPageHeader
          backHref={`/dashboard/invitations/${id}/manage`}
          backLabel="Control center"
          slug={access.invitation.slug}
          title="Team & ushers"
          description="Invite a co-host to help run the guest list, or an usher who only works the check-in desk. Content, design, billing, and team access stay with you."
        />

        {q.revoked && (
          <DashboardNotice tone="yes">Access revoked. That person can no longer open this invitation.</DashboardNotice>
        )}
        {q.error && (
          <DashboardNotice tone="no">That member or link was not found. It may already have been revoked.</DashboardNotice>
        )}

        <TeamInvite invitationId={id} />

        <DashboardSurface as="section" aria-labelledby="team-list-title" className="overflow-hidden">
          <div className="flex flex-col gap-1 border-b border-border p-5">
            <h2 id="team-list-title" className="text-base font-semibold text-foreground">
              Members and links
            </h2>
            <p className="text-sm leading-6 text-muted-foreground">
              Check each member&apos;s email. If someone looks unfamiliar, revoke their access right away.
            </p>
          </div>
          {team.length ? (
            <ul className="divide-y divide-border">
              {team.map((row) => (
                <TeamItem key={row.id} row={row} invitationId={id} />
              ))}
            </ul>
          ) : (
            <div className="p-5">
              <DashboardEmptyState
                title="No team members yet"
                description="Right now only you can open this invitation. Create a join link above to invite a co-host or usher."
              />
            </div>
          )}
        </DashboardSurface>
      </div>
    </section>
  );
}

function TeamItem({ row, invitationId }: { row: TeamRow; invitationId: number }) {
  const state = STATE_STYLE[row.state];
  const triggerLabel = row.state === 'active' ? 'Revoke access' : row.state === 'pending' ? 'Cancel link' : 'Remove';
  const confirmLabel =
    row.state === 'active' ? 'Confirm revoke' : row.state === 'pending' ? 'Confirm cancel' : 'Confirm remove';

  return (
    <li className="flex flex-col gap-3 p-4 transition-colors duration-150 hover:bg-muted/25 motion-reduce:transition-none sm:flex-row sm:items-center sm:p-5">
      <UserRound className="hidden h-5 w-5 shrink-0 text-muted-foreground sm:block" aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span dir="auto" className="text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
            {row.label}
          </span>
          <DashboardStatusBadge tone="neutral">{ROLE_COPY[row.role].name}</DashboardStatusBadge>
          <DashboardStatusBadge tone={state.tone}>{state.label}</DashboardStatusBadge>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-5 text-muted-foreground">
          {row.member ? (
            <>
              {row.member.name && (
                <span dir="auto" className="[overflow-wrap:anywhere]">
                  {row.member.name}
                </span>
              )}
              <span className="break-all">{row.member.email}</span>
              {row.acceptedAt && <span className="tabular-nums">Joined {when(row.acceptedAt)}</span>}
            </>
          ) : row.state === 'pending' ? (
            <>
              <span>Link not used yet</span>
              <span className="tabular-nums">Works until {when(row.expiresAt)}</span>
            </>
          ) : (
            <span className="tabular-nums">Link expired unused on {when(row.expiresAt)}</span>
          )}
        </div>
      </div>
      <div className="shrink-0">
        <ConfirmActionForm
          action={revokeTeamMember}
          fields={{ invitationId, rowId: row.id }}
          triggerLabel={triggerLabel}
          confirmLabel={confirmLabel}
          srContext={row.label}
          tone="destructive"
        />
      </div>
    </li>
  );
}
