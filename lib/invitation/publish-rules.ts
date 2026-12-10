import { normalizeStoredConfig } from './content-read';
import type { DetailConfig } from './detail-config';

/**
 * Publishing rules, as pure functions.
 *
 * Separated from `publish.ts` on purpose: these are the decisions worth testing
 * — how long an invitation stays live, and what makes one too empty to show a
 * guest — and they should not require a database connection to exercise.
 * `publish.ts` keeps the data access and depends on this, never the reverse.
 */

// Step B.13: the active period's rules live in `active-period.ts`; re-exported for the callers that read them from here.
export { ACTIVE_PERIOD_MONTHS, addMonths } from './active-period';

export class NotPublishableError extends Error {
  readonly reasons: string[];
  constructor(reasons: string[]) {
    super(`Invitation is not ready to publish: ${reasons.join('; ')}`);
    this.name = 'NotPublishableError';
    this.reasons = reasons;
  }
}

/**
 * Reasons this invitation should not go live yet, in display order.
 *
 * Deliberately shallow. The product decision is that the customer owns their
 * content, so this blocks only invitations that would render as an empty shell
 * — no name, or nothing scheduled. Per-event-type completeness is the editor's
 * job to guide, not a hard gate.
 */
export function publishBlockers(eventType: string, rawConfig: unknown): string[] {
  // Every reader must accept the stored config without dropping anything. The lenient read equals the strict schema here
  // except for a registration-form condition naming a missing question (D-035), which every reader handles and a save
  // no longer rewrites, so it must not hold publishing hostage.
  const { config, dropped } = normalizeStoredConfig(rawConfig ?? {});
  if (dropped.length || (rawConfig && (typeof rawConfig !== 'object' || Array.isArray(rawConfig)))) {
    return ['The configuration of the invitation is not valid. Save it again from the editor before publishing.'];
  }
  const reasons: string[] = [];

  if (!hasHonouree(eventType, config)) reasons.push(honoureeBlocker(eventType));

  const events = config.events ?? [];
  if (events.length === 0) {
    reasons.push('There is no event schedule yet.');
  } else if (!events.some((event) => Boolean(event.startAt))) {
    reasons.push('No event has a start time yet.');
  }

  return reasons;
}

/**
 * What `hasHonouree` found missing, in the host's words (AR-77). Each kind of invitation is told what its own rule asks
 * for: a wedding's rule asks for both full names, so a host who typed nicknames reads which names are meant; a company
 * event's rule asks for no person's name at all. Keep the cases in step with `hasHonouree`.
 */
export function honoureeBlocker(eventType: string): string {
  switch (eventType) {
    case 'wedding':
      return 'The full names on the invitation are not filled in yet.';
    case 'birthday':
      return 'The full name on the invitation is not filled in yet.';
    case 'corporate':
      return 'The name of the event or of the organisation is not filled in yet.';
    case 'aqiqah':
    case 'tasyakuran':
    case 'khitanan':
      return 'The name of the person honoured, or the title of the thanksgiving, is not filled in yet.';
    default:
      return 'The title of the invitation is not filled in yet.';
  }
}

/** Whoever the invitation is about must at least be named. */
export function hasHonouree(eventType: string, config: DetailConfig): boolean {
  switch (eventType) {
    case 'wedding':
      return Boolean(config.couple?.bride?.fullName && config.couple?.groom?.fullName);
    case 'birthday':
      return Boolean(config.birthdayPerson?.fullName);
    case 'corporate':
      return Boolean(config.corporateProfile?.eventName || config.corporateProfile?.organizationName);
    case 'aqiqah':
    case 'tasyakuran':
    case 'khitanan':
      return Boolean(config.ceremonyProfile?.honoureeName || config.ceremonyProfile?.thanksgivingTitle);
    default:
      // An unrecognised type still needs something on the page.
      return Boolean(config.settings?.title);
  }
}
