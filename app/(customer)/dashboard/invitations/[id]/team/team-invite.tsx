'use client';

import { useActionState, useState } from 'react';
import { MessageCircle, ShieldCheck, ShieldX } from 'lucide-react';
import { DashboardCopyButton } from '@/components/dashboard/copy-button';
import { DashboardNotice, DashboardSurface } from '@/components/dashboard/dashboard-primitives';
import {
  JOIN_LINK_TTL_DAYS,
  LABEL_MAX_CHARS,
  MEMBER_ROLES,
  ROLE_COPY,
  type MemberRole,
} from '@/lib/invitation/members';
import { createTeamLink, type CreateLinkState } from './actions';

const INITIAL: CreateLinkState = { status: 'idle' };

/** G-044 (D-057): the owner picks a role and names who the link is for; the new link is shown once, to copy or send. */
export function TeamInvite({ invitationId }: { invitationId: number }) {
  const [state, action, pending] = useActionState(createTeamLink, INITIAL);
  const [role, setRole] = useState<MemberRole>('usher');

  return (
    <DashboardSurface as="section" aria-labelledby="team-invite-title" className="flex flex-col gap-5 p-5">
      <div className="flex flex-col gap-1">
        <h2 id="team-invite-title" className="text-base font-semibold text-foreground">
          Invite a team member
        </h2>
        <p className="text-sm leading-6 text-muted-foreground">
          Create a single-use join link for one person. It stays active for {JOIN_LINK_TTL_DAYS} days and is only shown once.
        </p>
      </div>

      <form action={action} className="flex flex-col gap-5">
        <input type="hidden" name="invitationId" value={invitationId} />
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-sm font-semibold text-foreground">Role</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {MEMBER_ROLES.map((value) => {
              const copyFor = ROLE_COPY[value];
              const checked = role === value;
              return (
                <label
                  key={value}
                  className={`flex cursor-pointer flex-col gap-3 rounded-lg border p-4 transition-[background-color,border-color] duration-150 ease-[var(--ease-out-soft)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring motion-reduce:transition-none ${
                    checked ? 'border-primary bg-butter/35' : 'border-border bg-card hover:border-foreground/25 hover:bg-muted/35'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="role"
                      value={value}
                      checked={checked}
                      onChange={() => setRole(value)}
                      className="h-4 w-4 accent-primary"
                    />
                    <span className="text-sm font-semibold text-foreground">{copyFor.name}</span>
                  </span>
                  <span className="text-sm leading-6 text-muted-foreground">{copyFor.summary}</span>
                  <ul className="flex flex-col gap-1.5 text-xs leading-5 text-foreground">
                    {copyFor.can.map((line) => (
                      <li key={line} className="flex gap-2">
                        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-yes" aria-hidden="true" />
                        <span>{line}</span>
                      </li>
                    ))}
                    {copyFor.cannot.map((line) => (
                      <li key={line} className="flex gap-2 text-muted-foreground">
                        <ShieldX className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <span>
                          <span className="sr-only">Not included: </span>
                          {line}
                        </span>
                      </li>
                    ))}
                  </ul>
                </label>
              );
            })}
          </div>
        </fieldset>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-foreground">Who this link is for</span>
          <input
            name="label"
            required
            maxLength={LABEL_MAX_CHARS}
            placeholder="Example: Rina, guest desk"
            autoComplete="off"
            className="h-11 rounded-lg border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground transition-[border-color] duration-150 focus-visible:border-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          />
          <span className="text-xs text-muted-foreground">Only you see this note.</span>
        </label>

        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform,opacity] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:transform-none sm:w-fit"
        >
          {pending ? 'Creating link…' : 'Create link'}
        </button>
      </form>

      <div aria-live="polite">
        {state.status === 'error' && <DashboardNotice tone="no">{state.message}</DashboardNotice>}
        {state.status === 'created' && (
          <div className="flex flex-col gap-3 rounded-lg border border-yes/30 bg-mint/45 p-4">
            <p className="text-sm font-semibold text-foreground">
              The {ROLE_COPY[state.role].name} link for{' '}
              <span dir="auto" className="[overflow-wrap:anywhere]">
                {state.label}
              </span>{' '}
              is ready. Send it now, because it won&apos;t be shown again.
            </p>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-foreground">Join link</span>
              <input
                readOnly
                value={state.url}
                onFocus={(event) => event.currentTarget.select()}
                className="h-11 rounded-lg border border-yes/30 bg-card px-3 font-mono text-xs text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <DashboardCopyButton
                value={state.url}
                label="Copy link"
                copiedLabel="Copied"
                ariaLabel={`Copy join link for ${state.label}`}
                statusText="Join link copied to clipboard."
              />
              <a
                href={state.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-yes px-4 text-sm font-semibold text-primary-foreground transition-[opacity,transform] duration-150 ease-[var(--ease-out-soft)] hover:opacity-90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Send via WhatsApp
              </a>
            </div>
          </div>
        )}
      </div>
    </DashboardSurface>
  );
}
