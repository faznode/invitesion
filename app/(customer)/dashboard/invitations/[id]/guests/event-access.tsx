import { DashboardStatusBadge } from '@/components/dashboard/dashboard-primitives';
import { inviteField } from '@/lib/invitation/event-eligibility';
import { eventAnswerOf, type EventAnswer } from '@/lib/invitation/rsvp-events';
import { RSVP_ANSWER_TEXT } from '@/lib/invitation/rsvp-rules';
import { setCategoryInvitation, setGuestInvitedEvents, updateGuestOperation } from './actions';

/**
 * D-037: invite-only events on the host's guest page. Event titles, categories and guest names are host text and may be
 * long, hostile or right-to-left, so they wrap anywhere and resolve their own direction.
 */

const HOST_TEXT = '[overflow-wrap:anywhere]';
type InviteOnlyEvent = { id: string; title: string; invited: number };

const ANSWER_TONE = {
  CONFIRMED: 'yes',
  MAYBE: 'maybe',
  DECLINED: 'no',
} as const;

/** Invite-only events with how many guests are invited, and inviting a whole category at once. */
export function InviteOnlyPanel({
  invitationId,
  events,
  categories,
}: {
  invitationId: number;
  events: InviteOnlyEvent[];
  categories: string[];
}) {
  if (!events.length) return null;
  return (
    <section aria-labelledby="invite-only" className="rounded-xl border border-border bg-card p-5">
      <h2 id="invite-only" className="text-base font-semibold text-foreground">
        Invite-only events
      </h2>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">
        Only guests invited to an invite-only event see it on their page. Every other event stays visible to everyone.
      </p>
      <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
        {events.map((event) => (
          <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3 text-sm">
            <span dir="auto" className={`font-semibold text-foreground ${HOST_TEXT}`}>
              {event.title}
            </span>
            <span className="tabular-nums text-muted-foreground">{event.invited} guests invited</span>
          </li>
        ))}
      </ul>
      <form action={setCategoryInvitation} className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <input type="hidden" name="invitationId" value={invitationId} />
        <label className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-xs font-semibold text-foreground">Guest category</span>
          <select
            name="category"
            className="h-11 rounded-lg border border-input bg-background px-3 text-sm text-foreground transition-[border-color] duration-150 focus-visible:border-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
            <option value="">No category</option>
          </select>
        </label>
        <label className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-xs font-semibold text-foreground">Event</span>
          <select
            name="eventId"
            className="h-11 rounded-lg border border-input bg-background px-3 text-sm text-foreground transition-[border-color] duration-150 focus-visible:border-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.title}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            name="mode"
            value="add"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
          >
            Invite the category
          </button>
          <button
            type="submit"
            name="mode"
            value="remove"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
          >
            Withdraw the invitation
          </button>
        </div>
      </form>
    </section>
  );
}

/** Checkboxes for the invite-only events, inside the add-guest form. */
export function AddGuestInvites({ events }: { events: InviteOnlyEvent[] }) {
  if (!events.length) return null;
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1 text-xs font-semibold text-foreground">Also invite to an invite-only event</legend>
      {events.map((event) => (
        <label
          key={event.id}
          className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm text-foreground transition-colors duration-150 hover:bg-muted/50 motion-reduce:transition-none"
        >
          <input
            type="checkbox"
            name={inviteField(event.id)}
            className="h-4 w-4 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          <span dir="auto" className={HOST_TEXT}>
            {event.title}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/** One guest's invitations to invite-only events: what is set, and a folded form to change it. */
export function GuestInvites({
  invitationId,
  guestId,
  guestName,
  events,
  invited,
}: {
  invitationId: number;
  guestId: number;
  guestName: string;
  events: InviteOnlyEvent[];
  invited: ReadonlySet<string>;
}) {
  if (!events.length) return null;
  const names = events.filter((event) => invited.has(event.id)).map((event) => event.title);
  return (
    <details className="mt-3 rounded-lg border border-border bg-card px-3.5 py-1">
      <summary className="flex min-h-11 cursor-pointer items-center gap-1.5 text-xs font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        <span>Invite-only events:</span>
        <span dir="auto" className={`font-normal text-muted-foreground ${HOST_TEXT}`}>
          {names.length ? names.join(', ') : 'not invited'}
        </span>
      </summary>
      <form action={setGuestInvitedEvents} className="flex flex-col gap-2 pb-3 pt-1">
        <input type="hidden" name="invitationId" value={invitationId} />
        <input type="hidden" name="guestId" value={guestId} />
        <fieldset className="flex flex-col gap-1">
          <legend className="sr-only">Invite-only events for {guestName}</legend>
          {events.map((event) => (
            <label
              key={event.id}
              className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm text-foreground transition-colors duration-150 hover:bg-muted/50 motion-reduce:transition-none"
            >
              <input
                type="checkbox"
                name={inviteField(event.id)}
                defaultChecked={invited.has(event.id)}
                className="h-4 w-4 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
              <span dir="auto" className={HOST_TEXT}>
                {event.title}
              </span>
            </label>
          ))}
        </fieldset>
        <button
          type="submit"
          className="inline-flex min-h-11 w-fit items-center justify-center rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:transform-none"
        >
          Save event invitations
        </button>
      </form>
    </details>
  );
}

const EVENT_CHOICES = [
  ['CONFIRMED', 'Confirmed'],
  ['DECLINED', 'Declined'],
  ['MAYBE', 'Maybe'],
] as const;

/** Per-event answers the host can set for one guest (per-event RSVP with two or more events asked of this guest). */
export function GuestEventAnswers({
  invitationId,
  guestId,
  events,
  answers,
  maybe,
}: {
  invitationId: number;
  guestId: number;
  events: Array<{ id: string; title: string }>;
  answers: Record<string, EventAnswer>;
  maybe: boolean;
}) {
  if (events.length < 2) return null;
  return (
    <ul className="mt-3 flex flex-col divide-y divide-border rounded-lg border border-border">
      {events.map((event) => {
        const answer = eventAnswerOf(answers, event.id);
        const badgeTone = answer ? ANSWER_TONE[answer.status] : 'neutral';
        return (
          <li
            key={event.id}
            className="flex flex-col gap-2.5 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
              <span dir="auto" className={`font-semibold text-foreground ${HOST_TEXT}`}>
                {event.title}
              </span>
              <DashboardStatusBadge tone={badgeTone}>
                {answer ? RSVP_ANSWER_TEXT[answer.status] : 'No answer yet'}
              </DashboardStatusBadge>
            </div>
            <div className="flex flex-wrap gap-2">
              {EVENT_CHOICES.filter(([value]) => maybe || value !== 'MAYBE').map(([value, label]) => (
                <form key={value} action={updateGuestOperation}>
                  <input type="hidden" name="invitationId" value={invitationId} />
                  <input type="hidden" name="guestId" value={guestId} />
                  <input type="hidden" name="operation" value={`event:${event.id}:${value}`} />
                  <button
                    type="submit"
                    aria-pressed={answer?.status === value}
                    aria-label={`${label}: ${event.title}`}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-spring)] hover:border-foreground/20 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground motion-reduce:transition-none motion-reduce:transform-none"
                  >
                    {label}
                  </button>
                </form>
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
