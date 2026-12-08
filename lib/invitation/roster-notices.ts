/**
 * B-033: what a host reads after a roster write, from its outcome (`roster-outcomes.ts`), whichever writer handled it.
 * Call sites redirect with `rosterNotice(outcome)`; pages show `rosterErrorMessage(searchParams.error)`. Client-safe.
 */

/** The query a refusal redirects with (`error=phone`, `error=full`, …), or null when the write succeeded. */
export function rosterNotice(outcome: { kind: string; reason?: string }): string | null {
  switch (outcome.kind) {
    case 'saved':
    case 'approved':
    case 'rejected':
    case 'undone':
    case 'imported':
      return null;
    case 'invalid':
      return `error=${outcome.reason ?? 'invalid'}`;
    case 'full':
    case 'duplicate':
    case 'notfound':
    case 'unconfirmed':
      return `error=${outcome.kind}`;
    default:
      return 'error=invalid';
  }
}

const MESSAGES: Record<string, string> = {
  name: 'A name is required, 150 characters at most.',
  phone: 'This is not a valid WhatsApp number. Use a mobile number, for example 0812-3456-7890 or +62 812-3456-7890.',
  seats: 'The number of guests must be between 1 and 50.',
  category: 'A category is 50 characters at most.',
  full: 'This guest list has reached 3,000 guests, the limit for one invitation.',
  duplicate: 'Someone with this number (or name) is already on the guest list. Reject the request if it is the same person.',
  unconfirmed:
    'The change could not be confirmed as saved because the connection was interrupted. Check the guest list, then try again if it has not changed.',
  import: 'This import was already undone, or it was not found.',
  invalid: 'The data is not valid, or the guest was not found.',
};

/** The message for an `error` query value; unknown values read as the generic one. */
export function rosterErrorMessage(code: string | undefined): string | null {
  if (!code) return null;
  return MESSAGES[code] ?? MESSAGES.invalid;
}
