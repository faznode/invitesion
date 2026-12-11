import type { GuestEntry } from '@/lib/occasions/profiles';

export type GuestsStep = { href: string; body: string; done: boolean };

/**
 * Step E.5 (D-143, D-147): the guests step of the dashboard's readiness strip.
 *
 * For most invitations the host writes the list, so the step is done once a guest is on it. Where the invitation's
 * profile makes self-registration the way guests arrive (`selfRegistrationEntry` answers `lead`: the Community profile,
 * with both flags on), the step names the registration link instead and opens the guests page at its panel. It is done
 * once the host has opened the link, or once anybody is on the list.
 *
 * It only words a step: nothing here opens a link (D-143, point 1). A draft's link takes no registration until the
 * invitation is live, and the step says so, as the panel does.
 */
export function guestsStep(input: { invitationId: number; entry: GuestEntry; listed: number; linkOpen: boolean; live: boolean }): GuestsStep {
  const list = `/dashboard/invitations/${input.invitationId}/guests`;
  const onList = `${input.listed} on the list`;
  if (input.entry !== 'lead') return { href: list, body: input.listed > 0 ? onList : 'Each gets their own link', done: input.listed > 0 };
  const panel = `${list}#registration`;
  if (input.listed > 0) return { href: panel, body: onList, done: true };
  if (!input.linkOpen) return { href: panel, body: 'Guests sign up by a link', done: false };
  return { href: panel, body: input.live ? 'Registration link is open' : 'Link works once you publish', done: true };
}
