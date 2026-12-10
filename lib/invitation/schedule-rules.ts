import { z } from 'zod';

/**
 * An event ends after it starts. The rule both content writers judge inside their decision (`content-rules.ts` and
 * `services/api/src/content/rules.rs`, `schedule_issues`), shared through `contracts/vectors/content-rules.json`.
 *
 * - Judged on the events a save stores, and only when the save sent its events: a save of another section is never
 *   refused for a schedule the host did not touch.
 * - The two times are compared as the instants they name, to the millisecond, never as clock times: an end at 09:00 in
 *   one zone can be after a start at 10:00 in another.
 * - A time that names no instant (not text, a form the schema refuses, an offset no clock has) is the schema's to
 *   refuse, not this rule's; an event without a start or without an end is not judged.
 */

export const SCHEDULE_REASON = 'end-not-after-start' as const;

/** The only path a schedule refusal names: the end of the event at that position. */
export const SCHEDULE_ISSUE_PATH = /^events\.\d+\.endAt$/;

export type ScheduleIssue = { path: string; reason: typeof SCHEDULE_REASON };

const instantText = z.string().datetime({ offset: true });

/** The instant a stored time names, in Unix milliseconds (`date_parse_ms` in the engine), or null when it names none. */
function instantMs(value: unknown): number | null {
  if (typeof value !== 'string' || !instantText.safeParse(value).success) return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : ms;
}

/** The events whose end is not after their start, in the order of the events; empty unless the save sent its events. */
export function scheduleIssues(config: unknown, touchedSections: readonly string[]): ScheduleIssue[] {
  if (!touchedSections.includes('events')) return [];
  const events = config && typeof config === 'object' ? (config as { events?: unknown }).events : undefined;
  if (!Array.isArray(events)) return [];
  const issues: ScheduleIssue[] = [];
  events.forEach((event: unknown, index) => {
    if (!event || typeof event !== 'object' || Array.isArray(event)) return;
    const { startAt, endAt } = event as { startAt?: unknown; endAt?: unknown };
    const start = instantMs(startAt);
    const end = instantMs(endAt);
    if (start !== null && end !== null && end <= start) issues.push({ path: `events.${index}.endAt`, reason: SCHEDULE_REASON });
  });
  return issues;
}
