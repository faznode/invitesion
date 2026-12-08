/**
 * The active period of a published invitation (ADR-O24; `docs/build/contracts.md` §11): one rule in one place (step
 * B.13). Pure and without imports, so every reader can use it: the public page, the share action, the guests' photo
 * upload, the card export, the registration link and the guest's form actions.
 *
 * - The period starts at the first publication and is written once: `publishedAt`, and `expiresAt` twelve calendar
 *   months later. Nothing extends or pauses it: an unpublish, a new publication and a second paid order keep both dates.
 * - The boundary is strict: an invitation is active while `now <= expiresAt` and read-only from the first instant after.
 *   No job flips a status; the state is derived at each read.
 *
 * The engine carries the same three functions (`services/api/src/payment/decision.rs`); both suites run
 * `contracts/vectors/active-period.json`.
 */

/** Locked decision 5: twelve months of active life from the first publication. */
export const ACTIVE_PERIOD_MONTHS = 12;

/**
 * Adds whole months, clamping to the end of a shorter target month and keeping the time of day.
 *
 * Naive `setMonth` rolls over: 31 August plus six months lands on 2 or 3 March rather than 28 February. For a
 * twelve-month window that only bites on 29 February, but an expiry date that silently moves is not left to luck.
 * Evaluated in the process's time zone, which is UTC in every deployment and in the engine.
 */
export function addMonths(from: Date, months: number): Date {
  const result = new Date(from);
  const targetMonth = result.getMonth() + months;
  result.setMonth(targetMonth);
  if (result.getMonth() !== ((targetMonth % 12) + 12) % 12) result.setDate(0);
  return result;
}

export type ActivePeriod = { publishedAt: Date; expiresAt: Date };

/**
 * The period a publication at `now` gives an invitation: the stored dates where it has them (written once, never
 * extended), otherwise `now` and twelve calendar months after it.
 */
export function activePeriodFor(stored: { publishedAt?: Date | null; expiresAt?: Date | null }, now: Date): ActivePeriod {
  const publishedAt = stored.publishedAt ?? now;
  return { publishedAt, expiresAt: stored.expiresAt ?? addMonths(publishedAt, ACTIVE_PERIOD_MONTHS) };
}

/**
 * Whether the active period is over at `now`: strictly after `expiresAt`. At the instant of `expiresAt` the invitation
 * is still active; one millisecond later it is read-only. An invitation without `expiresAt` was never published and has
 * no period to end.
 */
export function activePeriodOver(expiresAt: Date | null | undefined, now: Date | number): boolean {
  if (!expiresAt) return false;
  return expiresAt.getTime() < (typeof now === 'number' ? now : now.getTime());
}
