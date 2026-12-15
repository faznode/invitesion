import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { ConfirmActionForm } from '@/components/dashboard/confirm-action-form';
import {
  DashboardEmptyState,
  DashboardMetricStrip,
  DashboardNotice,
  DashboardPageHeader,
  DashboardStatusBadge,
  DashboardSurface,
  type DashboardTone,
} from '@/components/dashboard/dashboard-primitives';
import { getUser } from '@/lib/db/queries';
import { metadataBehindFlag } from '@/lib/flag-metadata';
import { isFlagOn } from '@/lib/flags';
import { invitationStatusLabel, type Locale } from '@/lib/i18n';
import {
  memberHome,
  WORKSPACE_ROLE_AS_MEMBER,
  WORKSPACE_ROLES,
  workspaceRoleCopy,
  type TeamRowState,
} from '@/lib/invitation/members';
import { getLocale } from '@/lib/locale-server';
import {
  assignableInvitations,
  clientInvitations,
  ownedWorkspace,
  workspaceMemberships,
  workspaceStaff,
  type ClientInvitation,
} from '@/lib/workspace/workspace-db';
import {
  assignClientAction,
  createWorkspaceAction,
  leaveWorkspaceAction,
  revokeStaffAction,
  unassignClientAction,
} from './actions';
import { StaffLinkForm } from './staff-link-form';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  await getLocale();
  // AR-74: the page answers not found while WORKSPACES is off, and then it names no title either.
  return metadataBehindFlag('WORKSPACES', {
    title: `${COPY.eyebrow} — Invitesion`,
    robots: { index: false, follow: false },
  });
}

type NoticeKey =
  | 'created'
  | 'revoked'
  | 'assigned'
  | 'unassigned'
  | 'left'
  | 'joined'
  | 'name'
  | 'exists'
  | 'client'
  | 'notfound';
const SUCCESS_NOTICES = ['created', 'revoked', 'assigned', 'unassigned', 'left', 'joined'] as const satisfies readonly NoticeKey[];
const ERROR_NOTICES = ['name', 'exists', 'client', 'notfound'] as const satisfies readonly NoticeKey[];

/** Every string the page shows, in the source language (ADR-O25). */
const COPY = {
  eyebrow: 'Workspace',
  defaultTitle: 'Reseller workspace',
  intro:
    'Manage client invitations with your staff. You remain the owner of every invitation: content, theme, payment, and publishing stay under your account.',
  notices: {
    created: 'Workspace created. Add client invitations and staff below.',
    revoked: 'Access revoked. That staff member is signed out of workspace tools on their next request.',
    assigned: 'Client invitation saved.',
    unassigned: 'The invitation is personal again. Staff can no longer open it.',
    left: 'You have left that workspace.',
    joined: "You have joined. That workspace's client invitations are below.",
    name: 'A workspace name must be 2 to 80 characters.',
    exists: 'This account already has a workspace.',
    client: "Write the client's name, 2 to 80 characters.",
    notfound: 'The change could not be saved. Reload the page and try again.',
  } satisfies Record<NoticeKey, string>,
  disabled: 'This workspace is disabled. Staff cannot open client invitations until it is enabled again.',
  createHeading: 'Create a workspace',
  createHelp: 'One account owns one workspace. Staff you invite see this name.',
  nameLabel: 'Workspace name',
  namePlaceholder: 'Melati Invitation Studio',
  createButton: 'Create workspace',
  staffedHeading: 'Workspaces you staff',
  rolePrefix: 'Role',
  noClients: 'This workspace has no client invitations yet.',
  openDesk: 'Open the check-in desk',
  manageGuests: 'Manage guests',
  leave: 'Leave workspace',
  confirmLeave: 'Confirm leave',
  unnamedClient: 'No client name',
  clientsHeading: 'Client invitations',
  clientsEmpty: 'No client invitations yet.',
  clientsEmptyHelp: 'Pick one of your invitations below to manage it with your staff.',
  open: 'Open',
  openInvitation: 'invitation',
  makePersonal: 'Make personal',
  confirmPersonal: 'Confirm personal',
  invitationLabel: 'Invitation',
  clientLabel: 'Client name',
  assignButton: 'Make it a client invitation',
  staffHeading: 'Staff',
  staffEmpty: 'No staff or active links yet.',
  staffEmptyHelp: 'Create a one-time join link below to invite a manager or check-in desk helper.',
  revoke: 'Revoke',
  confirmRevoke: 'Confirm revoke',
  states: {
    active: 'Active',
    pending: 'Waiting to be accepted',
    expired: 'Link expired',
  } satisfies Record<TeamRowState, string>,
} as const;

type PageCopy = typeof COPY;

const INVITATION_TONE: Record<string, DashboardTone> = {
  PUBLISHED: 'yes',
  DRAFT: 'maybe',
  EXPIRED: 'neutral',
};

const STAFF_TONE: Record<TeamRowState, DashboardTone> = {
  active: 'yes',
  pending: 'maybe',
  expired: 'neutral',
};

const FIELD_CLASS =
  'h-11 w-full rounded-lg border border-input bg-background px-3.5 text-sm text-foreground transition-[border-color] duration-150 ease-[var(--ease-out-soft)] placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

function noticeFrom(params: Record<string, string | undefined>, copy: PageCopy): { text: string; error: boolean } | null {
  const error = ERROR_NOTICES.find((key) => params.error === key);
  if (error) return { text: copy.notices[error], error: true };
  const success = SUCCESS_NOTICES.find((key) => params[key]);
  return success ? { text: copy.notices[success], error: false } : null;
}

/**
 * G-052 (D-067): the reseller workspace. Its owner names it, makes their own invitations client invitations and
 * manages staff links; staff see the client invitations of the workspaces they staff, each opening on the page their
 * role allows. Administrator accounts and the flag off: 404. English, the source language (ADR-O25).
 */
export default async function WorkspacePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!isFlagOn('WORKSPACES')) notFound();
  const user = await getUser();
  if (!user) redirect('/sign-in');
  if (user.role === 'ADMIN') notFound();

  const [owned, memberships, params, locale] = await Promise.all([
    ownedWorkspace(user.id),
    workspaceMemberships(user.id),
    searchParams,
    getLocale(),
  ]);
  const copy = COPY;
  const roles = workspaceRoleCopy(locale);
  const notice = noticeFrom(params, copy);
  const staffed = await Promise.all(
    memberships.map(async (membership) => ({
      membership,
      invitations: await clientInvitations(membership.workspaceId),
    })),
  );

  return (
    <section className="min-h-full bg-muted p-4 lg:p-8">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <DashboardPageHeader
          title={owned ? owned.name : copy.defaultTitle}
          description={copy.intro}
          badge={
            owned ? (
              <DashboardStatusBadge tone={owned.disabledAt ? 'maybe' : 'yes'}>
                {owned.disabledAt ? 'Disabled' : 'Active workspace'}
              </DashboardStatusBadge>
            ) : undefined
          }
        />

        {notice ? (
          <DashboardNotice tone={notice.error ? 'no' : 'yes'} role={notice.error ? 'alert' : 'status'}>
            {notice.text}
          </DashboardNotice>
        ) : null}

        {owned && owned.disabledAt ? <DashboardNotice tone="maybe">{copy.disabled}</DashboardNotice> : null}

        {owned && !owned.disabledAt ? <OwnerSections workspaceId={owned.id} ownerId={user.id} locale={locale} /> : null}

        {!owned ? (
          <DashboardSurface as="section" aria-labelledby="create-heading" className="flex flex-col gap-4 p-5 sm:p-6">
            <div className="space-y-1">
              <h2 id="create-heading" className="text-base font-semibold text-foreground">
                {copy.createHeading}
              </h2>
              <p className="text-sm leading-6 text-muted-foreground">{copy.createHelp}</p>
            </div>
            <form action={createWorkspaceAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex flex-1 flex-col gap-1.5">
                <label htmlFor="workspace-name" className="text-xs font-medium text-muted-foreground">
                  {copy.nameLabel}
                </label>
                <input
                  id="workspace-name"
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  dir="auto"
                  placeholder={copy.namePlaceholder}
                  className={FIELD_CLASS}
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
              >
                {copy.createButton}
              </button>
            </form>
          </DashboardSurface>
        ) : null}

        {staffed.length > 0 ? (
          <section aria-labelledby="staffed-heading" className="flex flex-col gap-4">
            <h2 id="staffed-heading" className="text-base font-semibold text-foreground">
              {copy.staffedHeading}
            </h2>
            {staffed.map(({ membership, invitations }) => (
              <DashboardSurface key={membership.workspaceId} as="article" className="flex flex-col gap-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 dir="auto" className="text-base font-semibold text-foreground [overflow-wrap:anywhere]">
                    {membership.name}
                  </h3>
                  <DashboardStatusBadge tone="neutral">
                    {copy.rolePrefix}: {roles[membership.role].name}
                  </DashboardStatusBadge>
                </div>

                {invitations.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{copy.noClients}</p>
                ) : (
                  <ul className="flex flex-col divide-y divide-border">
                    {invitations.map((invitation) => (
                      <li
                        key={invitation.invitationId}
                        className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <ClientName invitation={invitation} />
                        {/* A full page load: the check-in desk needs its own camera policy (D-056). */}
                        <a
                          href={memberHome(invitation.invitationId, WORKSPACE_ROLE_AS_MEMBER[membership.role])}
                          className="inline-flex min-h-11 w-fit shrink-0 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                        >
                          {membership.role === 'desk' ? copy.openDesk : copy.manageGuests}
                          <span className="sr-only">: {invitation.clientLabel ?? invitation.slug}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="border-t border-border pt-3">
                  <ConfirmActionForm
                    action={leaveWorkspaceAction}
                    fields={{ workspaceId: membership.workspaceId }}
                    triggerLabel={copy.leave}
                    confirmLabel={copy.confirmLeave}
                    srContext={membership.name}
                    tone="destructive"
                  />
                </div>
              </DashboardSurface>
            ))}
          </section>
        ) : null}
      </div>
    </section>
  );
}

function ClientName({ invitation }: { invitation: ClientInvitation }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span dir="auto" className="text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
        {invitation.clientLabel ?? COPY.unnamedClient}
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs text-muted-foreground [overflow-wrap:anywhere]">/{invitation.slug}</span>
        <DashboardStatusBadge tone={INVITATION_TONE[invitation.status] ?? 'neutral'}>
          {invitationStatusLabel(invitation.status)}
        </DashboardStatusBadge>
      </div>
    </div>
  );
}

async function OwnerSections({ workspaceId, ownerId, locale }: { workspaceId: number; ownerId: number; locale: Locale }) {
  const [clients, assignable, staff] = await Promise.all([
    clientInvitations(workspaceId),
    assignableInvitations(ownerId),
    workspaceStaff(workspaceId),
  ]);
  const copy = COPY;
  const roles = workspaceRoleCopy(locale);
  const activeStaffCount = staff.filter((row) => row.state === 'active').length;
  const pendingStaffCount = staff.filter((row) => row.state === 'pending').length;

  return (
    <>
      <DashboardMetricStrip
        items={[
          { label: 'Client invitations', value: clients.length },
          { label: 'Active staff', value: activeStaffCount },
          { label: 'Pending links', value: pendingStaffCount },
        ]}
      />

      <DashboardSurface as="section" aria-labelledby="clients-heading" className="flex flex-col gap-4 p-5 sm:p-6">
        <h2 id="clients-heading" className="text-base font-semibold text-foreground">
          {copy.clientsHeading}
        </h2>
        {clients.length === 0 ? (
          <DashboardEmptyState title={copy.clientsEmpty} description={copy.clientsEmptyHelp} />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {clients.map((invitation) => (
              <li
                key={invitation.invitationId}
                className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <ClientName invitation={invitation} />
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <a
                    href={`/dashboard/invitations/${invitation.invitationId}/manage`}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
                  >
                    {copy.open}
                    <span className="sr-only">
                      {' '}
                      {copy.openInvitation} {invitation.clientLabel ?? invitation.slug}
                    </span>
                  </a>
                  <ConfirmActionForm
                    action={unassignClientAction}
                    fields={{ invitationId: invitation.invitationId }}
                    triggerLabel={copy.makePersonal}
                    confirmLabel={copy.confirmPersonal}
                    srContext={invitation.clientLabel ?? invitation.slug}
                    tone="caution"
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        {assignable.length > 0 ? (
          <form action={assignClientAction} className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-1.5 sm:w-52">
              <label htmlFor="assign-invitation" className="text-xs font-medium text-muted-foreground">
                {copy.invitationLabel}
              </label>
              <select id="assign-invitation" name="invitationId" className={FIELD_CLASS}>
                {assignable.map((invitation) => (
                  <option key={invitation.invitationId} value={invitation.invitationId}>
                    /{invitation.slug}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-1 flex-col gap-1.5">
              <label htmlFor="assign-client" className="text-xs font-medium text-muted-foreground">
                {copy.clientLabel}
              </label>
              <input
                id="assign-client"
                name="clientLabel"
                required
                minLength={2}
                maxLength={80}
                dir="auto"
                placeholder="Budi & Sari"
                className={FIELD_CLASS}
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
            >
              {copy.assignButton}
            </button>
          </form>
        ) : null}
      </DashboardSurface>

      <DashboardSurface as="section" aria-labelledby="staff-heading" className="flex flex-col gap-4 p-5 sm:p-6">
        <div className="space-y-1">
          <h2 id="staff-heading" className="text-base font-semibold text-foreground">
            {copy.staffHeading}
          </h2>
          <p className="text-sm leading-6 text-muted-foreground">
            {roles.manager.name}: {roles.manager.summary} {roles.desk.name}: {roles.desk.summary}
          </p>
        </div>

        {staff.length === 0 ? (
          <DashboardEmptyState title={copy.staffEmpty} description={copy.staffEmptyHelp} />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {staff.map((row) => (
              <li key={row.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-col gap-1">
                  <span dir="auto" className="text-sm font-semibold text-foreground [overflow-wrap:anywhere]">
                    {row.label}
                  </span>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{roles[row.role].name}</span>
                    <DashboardStatusBadge tone={STAFF_TONE[row.state]}>{copy.states[row.state]}</DashboardStatusBadge>
                    {row.state === 'active' && row.email ? (
                      <span className="[overflow-wrap:anywhere]">
                        {row.name ? `${row.name}, ` : ''}
                        {row.email}
                      </span>
                    ) : null}
                  </div>
                </div>
                <ConfirmActionForm
                  action={revokeStaffAction}
                  fields={{ rowId: row.id }}
                  triggerLabel={copy.revoke}
                  confirmLabel={copy.confirmRevoke}
                  srContext={row.label}
                  tone="destructive"
                />
              </li>
            ))}
          </ul>
        )}

        <StaffLinkForm
          locale={locale}
          roleNames={
            Object.fromEntries(WORKSPACE_ROLES.map((role) => [role, roles[role].name])) as Record<
              (typeof WORKSPACE_ROLES)[number],
              string
            >
          }
        />
      </DashboardSurface>
    </>
  );
}
