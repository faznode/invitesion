import { ClipboardList, TriangleAlert } from 'lucide-react';
import { DashboardCopyButton } from '@/components/dashboard/copy-button';
import type { GuestRegistration } from '@/lib/db/schema';

type Action = (formData: FormData) => Promise<void>;

/**
 * B-033: the host's self-registration link and the queue of requests waiting for a decision. Server-rendered forms
 * only; the actions go through the roster writer. A rejected request is deleted, an approved one becomes a guest.
 */
export function RegistrationPanel({
  invitationId,
  url,
  pending,
  linkAction,
  decisionAction,
  lead = false,
  live = true,
}: {
  invitationId: number;
  /** The open link (the self-registration page's address with its token), or null while registration is closed. */
  url: string | null;
  pending: GuestRegistration[];
  linkAction: Action;
  decisionAction: Action;
  /** Step E.5: the occasion's profile makes self-registration the way guests arrive (`selfRegistrationEntry`). */
  lead?: boolean;
  /** False while the invitation is a draft or past its active period: the public page then takes no registration (`registrationOpen`). */
  live?: boolean;
}) {
  return (
    <section id="registration" aria-labelledby="registration-title" data-registration-lead={lead || undefined} className="rounded-xl border border-border bg-card p-5">
      <h2 id="registration-title" className="flex items-center gap-2 text-base font-semibold text-foreground">
        <ClipboardList className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        {lead ? 'How guests arrive: self-registration' : 'Self-registration'}
      </h2>
      <p className="mt-1.5 max-w-2xl text-pretty text-sm leading-6 text-muted-foreground">
        {lead
          ? 'Guests of an event like this one usually sign themselves up. Share the registration link where you announce the event. Each request waits for your approval: an approved one joins the guest list, a rejected one is deleted. You can still add a guest by hand below.'
          : 'Share the registration link so guests can sign up themselves. Each request waits for your approval: an approved one joins the guest list, a rejected one is deleted.'}
      </p>
      {!live && (
        <p
          data-registration-not-live
          className="mt-3 flex max-w-2xl items-start gap-2.5 rounded-lg border border-maybe/30 bg-butter/55 px-3.5 py-2.5 text-sm leading-relaxed text-maybe"
        >
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            This invitation is not live right now, so the registration link takes no registrations. Share the link once the invitation is published and active.
          </span>
        </p>
      )}
      {url ? (
        <div className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <label className="block min-w-0 flex-1 text-xs font-semibold text-foreground">
              Registration link
              <input
                readOnly
                value={url}
                className="mt-1.5 h-11 w-full rounded-lg border border-input bg-muted px-3 font-mono text-xs text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
            </label>
            <DashboardCopyButton
              value={url}
              label="Copy link"
              copiedLabel="Link copied"
              ariaLabel="Copy registration link"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <LinkForm invitationId={invitationId} action="rotate" label="Replace the link (the old one stops working)" linkAction={linkAction} />
            <LinkForm invitationId={invitationId} action="close" label="Close registration" linkAction={linkAction} danger />
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <LinkForm invitationId={invitationId} action="open" label="Open registration" linkAction={linkAction} primary />
        </div>
      )}
      <h3 className="mt-6 text-sm font-semibold text-foreground">
        Waiting for approval <span className="font-normal tabular-nums text-muted-foreground">({pending.length})</span>
      </h3>
      {pending.length ? (
        <ul className="mt-3 divide-y divide-border rounded-lg border border-border">
          {pending.map((registration) => (
            <li
              key={registration.id}
              className="flex flex-col gap-3 p-3.5 transition-colors duration-100 hover:bg-muted/35 sm:flex-row sm:items-center motion-reduce:transition-none"
            >
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-foreground [overflow-wrap:anywhere]" dir="auto">
                  {registration.name}
                </p>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
                  <span>{registration.phone || 'No number'}</span>
                  <span>
                    {registration.guestCount} {registration.guestCount === 1 ? 'person' : 'people'}
                  </span>
                  <span>{registration.createdAt.toLocaleString('en-GB')}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <DecisionForm invitationId={invitationId} registrationId={registration.id} decision="approve" decisionAction={decisionAction} />
                <DecisionForm invitationId={invitationId} registrationId={registration.id} decision="reject" decisionAction={decisionAction} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">No requests yet.</p>
      )}
    </section>
  );
}

function LinkForm({
  invitationId,
  action,
  label,
  linkAction,
  primary,
  danger,
}: {
  invitationId: number;
  action: 'open' | 'rotate' | 'close';
  label: string;
  linkAction: Action;
  primary?: boolean;
  danger?: boolean;
}) {
  return (
    <form action={linkAction}>
      <input type="hidden" name="invitationId" value={invitationId} />
      <input type="hidden" name="action" value={action} />
      <button
        className={
          primary
            ? 'inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none'
            : danger
              ? 'inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-muted-foreground transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-destructive/35 hover:bg-blush/45 hover:text-destructive active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none'
              : 'inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none'
        }
      >
        {label}
      </button>
    </form>
  );
}

function DecisionForm({
  invitationId,
  registrationId,
  decision,
  decisionAction,
}: {
  invitationId: number;
  registrationId: number;
  decision: 'approve' | 'reject';
  decisionAction: Action;
}) {
  return (
    <form action={decisionAction}>
      <input type="hidden" name="invitationId" value={invitationId} />
      <input type="hidden" name="registrationId" value={registrationId} />
      <input type="hidden" name="decision" value={decision} />
      <button
        className={
          decision === 'approve'
            ? 'inline-flex min-h-11 items-center rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none'
            : 'inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-destructive/35 hover:bg-blush/45 hover:text-destructive active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none'
        }
      >
        {decision === 'approve' ? 'Approve' : 'Reject'}
      </button>
    </form>
  );
}
