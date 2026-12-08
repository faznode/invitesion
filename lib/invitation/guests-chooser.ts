/**
 * Where `/dashboard/guests` leads (step B.15, part 3; D-098).
 *
 * The address used to be a second guest list beside the per-invitation roster, with its own add form and its own
 * "sent" button. It is a thin chooser now: guests are managed in one place, `/dashboard/invitations/[id]/guests`.
 * This is the whole decision, kept pure so the page only renders it (`tests/b15-guests-chooser.test.ts`).
 */

export type GuestsEntry = { kind: 'empty' } | { kind: 'roster'; href: string } | { kind: 'choose' };

/** What the address may carry: the invitation an old link named, and the roster's list filter. */
export type GuestsQuery = { invitation?: unknown; q?: unknown; rsvp?: unknown };

const text = (value: unknown): string | undefined => (typeof value === 'string' && value ? value : undefined);

/** The per-invitation roster's address, with the list filter (`q`, `rsvp`) when one is given; nothing else is carried. */
export function rosterHref(invitationId: number, filter: { q?: unknown; rsvp?: unknown } = {}): string {
  const params = new URLSearchParams();
  const q = text(filter.q);
  const rsvp = text(filter.rsvp);
  if (q) params.set('q', q);
  if (rsvp) params.set('rsvp', rsvp);
  const query = params.toString();
  return `/dashboard/invitations/${invitationId}/guests${query ? `?${query}` : ''}`;
}

/**
 * `ownIds` are the host's own invitations, newest first. An old `?invitation=<id>` link lands on that invitation's
 * roster when the id is one of them; any other value is ignored rather than answered, so the address never says
 * whether somebody else's invitation exists. Without one: no invitation is the empty state, a single invitation goes
 * straight to its roster, several are a choice.
 */
export function guestsEntry(ownIds: readonly number[], query: GuestsQuery): GuestsEntry {
  const named = text(query.invitation);
  const requested = named && /^[1-9]\d*$/.test(named) ? Number(named) : null;
  if (requested !== null && ownIds.includes(requested)) return { kind: 'roster', href: rosterHref(requested, query) };
  if (ownIds.length === 0) return { kind: 'empty' };
  if (ownIds.length === 1) return { kind: 'roster', href: rosterHref(ownIds[0], query) };
  return { kind: 'choose' };
}
