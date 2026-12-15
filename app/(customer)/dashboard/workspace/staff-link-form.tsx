'use client';

import { useActionState } from 'react';
import { ExternalLink, Link2, Loader2 } from 'lucide-react';
import { DashboardCopyButton } from '@/components/dashboard/copy-button';
import { DashboardNotice } from '@/components/dashboard/dashboard-primitives';
import type { Locale } from '@/lib/i18n';
import { WORKSPACE_ROLES, type WorkspaceRole } from '@/lib/invitation/members';
import { createStaffLinkAction, type StaffLinkState } from './actions';

const INITIAL: StaffLinkState = { status: 'idle' };

const COPY = {
  labelField: 'For whom',
  labelPlaceholder: 'Rina, guest desk',
  roleField: 'Role',
  submit: 'Create link',
  pending: 'Creating...',
  createdBefore: 'Link for',
  createdAs: 'as',
  createdAfter: 'Copy it now: this link is shown once and works for 7 days for one account.',
  urlLabel: 'Join link',
  copyLabel: 'Copy link',
  copiedLabel: 'Copied',
  whatsapp: 'Send via WhatsApp',
} as const;

const FIELD_CLASS =
  'h-11 w-full rounded-lg border border-input bg-background px-3.5 text-sm text-foreground transition-[border-color] duration-150 ease-[var(--ease-out-soft)] placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none';

/** G-052 (D-067): the owner makes a one-time staff link; the secret is shown here once and never again. */
export function StaffLinkForm({ locale: _locale, roleNames }: { locale: Locale; roleNames: Record<WorkspaceRole, string> }) {
  const [state, action, pending] = useActionState(createStaffLinkAction, INITIAL);
  const copy = COPY;

  return (
    <div className="flex flex-col gap-4 border-t border-border pt-4">
      <form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-1.5">
          <label htmlFor="staff-label" className="text-xs font-medium text-muted-foreground">
            {copy.labelField}
          </label>
          <input
            id="staff-label"
            name="label"
            required
            maxLength={60}
            autoComplete="off"
            dir="auto"
            placeholder={copy.labelPlaceholder}
            className={FIELD_CLASS}
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:w-48">
          <label htmlFor="staff-role" className="text-xs font-medium text-muted-foreground">
            {copy.roleField}
          </label>
          <select id="staff-role" name="role" defaultValue="manager" className={FIELD_CLASS}>
            {WORKSPACE_ROLES.map((role) => (
              <option key={role} value={role}>
                {roleNames[role]}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform,opacity] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:transform-none"
        >
          {pending ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <Link2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {pending ? copy.pending : copy.submit}
        </button>
      </form>

      <div aria-live="polite">
        {state.status === 'error' ? (
          <DashboardNotice tone="no" role="alert">
            {state.message}
          </DashboardNotice>
        ) : null}

        {state.status === 'created' ? (
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/60 p-4">
            <p className="text-sm leading-6 text-foreground">
              {copy.createdBefore}{' '}
              <strong dir="auto" className="[overflow-wrap:anywhere]">
                {state.label}
              </strong>{' '}
              {copy.createdAs} {roleNames[state.role]}. {copy.createdAfter}
            </p>
            <label htmlFor="staff-link-url" className="sr-only">
              {copy.urlLabel}
            </label>
            <input
              id="staff-link-url"
              readOnly
              value={state.url}
              onFocus={(event) => event.currentTarget.select()}
              className="h-11 w-full rounded-lg border border-input bg-card px-3.5 font-mono text-xs text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            <div className="flex flex-wrap items-center gap-2">
              <DashboardCopyButton
                value={state.url}
                label={copy.copyLabel}
                copiedLabel={copy.copiedLabel}
                ariaLabel={`Copy join link for ${state.label}`}
                statusText={`Copied join link for ${state.label}.`}
              />
              <a
                href={state.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                {copy.whatsapp}
              </a>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
