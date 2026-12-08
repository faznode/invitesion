/**
 * The two values a `datetime-local` picker moves between (step B.15, part 3; CW-23, CW-29).
 *
 * The detail schema stores an event's start and the RSVP deadline as ISO strings with an offset
 * (`z.string().datetime({ offset: true })` in `detail-config.ts`); a `datetime-local` input holds a wall-clock time
 * with none, and the schema refuses that. The offset to add is the event's: the zone `eventOperations.timezone` names,
 * Asia/Jakarta when it names none. For the three Indonesian zones the result is exactly the offset the guest page
 * reads as WIB, WITA or WIT (`event-time.ts`).
 *
 * Pure, and its imports are a table and two pure readers of it: a client component can use it.
 * `tests/b15-datetime-local.test.ts` holds every result against the schema; `tests/b15-editor-pickers.test.ts` holds
 * the zone a picker works in.
 */
import { INDONESIAN_ZONES, indonesianZoneOf, isIndonesianZone, type IndonesianZone } from './event-time';

export const DEFAULT_EVENT_ZONE: IndonesianZone = 'Asia/Jakarta';

/** WIB, WITA and WIT, as hosts write them in the free-text zone field, to the zone each names. */
const ZONE_BY_LABEL = Object.fromEntries(Object.entries(INDONESIAN_ZONES).map(([zone, label]) => [label, zone])) as Record<string, IndonesianZone>;

const formatters = new Map<string, Intl.DateTimeFormat>();

/** The formatter for a zone, or null when this runtime does not know the zone. */
function formatterFor(timeZone: string): Intl.DateTimeFormat | null {
  const known = formatters.get(timeZone);
  if (known) return known;
  try {
    const created = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    formatters.set(timeZone, created);
    return created;
  } catch {
    return null;
  }
}

/**
 * The zone the pickers work in: the IANA name the invitation holds, or the one WIB, WITA or WIT names; Asia/Jakarta
 * when the field is empty or names a zone nobody knows, so a typing mistake in Settings cannot break the editor.
 */
export function pickerZone(name?: string | null): string {
  const zone = name?.trim();
  if (!zone) return DEFAULT_EVENT_ZONE;
  const byLabel = ZONE_BY_LABEL[zone.toUpperCase()];
  if (byLabel) return byLabel;
  return formatterFor(zone) ? zone : DEFAULT_EVENT_ZONE;
}

/**
 * The zone one picker works in. A value saved with an Indonesian offset keeps its own zone, which is the zone the guest
 * page shows it in (`event-time.ts`): a WITA event stays a WITA event when its time is moved, whatever the invitation's
 * zone says. Every other value, and an empty field, use the invitation's zone as `pickerZone` reads it.
 */
export function pickerZoneFor(stored: string | null | undefined, zoneName?: string | null): string {
  return indonesianZoneOf(stored) ?? pickerZone(zoneName);
}

/** What a picker calls its zone beside its label: WIB, WITA or WIT, and the zone's own name for any other. */
export function pickerZoneLabel(timeZone: string): string {
  return isIndonesianZone(timeZone) ? INDONESIAN_ZONES[timeZone] : timeZone;
}

type WallClock = { year: number; month: number; day: number; hour: number; minute: number; second: number };

/** The wall-clock reading of an instant in a zone `pickerZone` returned. */
function wallClock(instant: number, timeZone: string): WallClock {
  const parts = Object.fromEntries((formatterFor(timeZone) ?? formatterFor(DEFAULT_EVENT_ZONE)!).formatToParts(new Date(instant)).map((part) => [part.type, part.value]));
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day), hour: Number(parts.hour), minute: Number(parts.minute), second: Number(parts.second) };
}

/** How many minutes the zone is ahead of UTC at an instant: 420 for Asia/Jakarta. */
function offsetMinutes(instant: number, timeZone: string): number {
  const wall = wallClock(instant, timeZone);
  const asUtc = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second);
  return Math.round((asUtc - Math.floor(instant / 1000) * 1000) / 60_000);
}

const pad = (value: number, length = 2) => String(value).padStart(length, '0');

/**
 * Stored value to what the picker shows: `2026-08-01T10:00` for `2026-08-01T10:00:00+07:00` in Asia/Jakarta, whatever
 * offset the value was stored with. An empty string for a missing or unreadable value, so the picker shows nothing
 * rather than a wrong time. Seconds are not shown.
 */
export function toDateTimeLocal(stored: string | null | undefined, zoneName?: string | null): string {
  if (!stored) return '';
  const instant = Date.parse(stored);
  if (Number.isNaN(instant)) return '';
  const wall = wallClock(instant, pickerZone(zoneName));
  return `${pad(wall.year, 4)}-${pad(wall.month)}-${pad(wall.day)}T${pad(wall.hour)}:${pad(wall.minute)}`;
}

/**
 * What the picker holds to the stored value, with the zone's offset at that wall-clock time:
 * `2026-08-01T10:00:00+07:00`. `undefined` for an empty input or a date that does not exist, which is how the editor
 * clears a field.
 *
 * Where a clock change skips the chosen time (never in Indonesia), the result is still a valid value within the hour.
 */
export function fromDateTimeLocal(local: string | null | undefined, zoneName?: string | null): string | undefined {
  const match = local?.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/);
  if (!match) return undefined;
  const [year, month, day, hour, minute, second] = [match[1], match[2], match[3], match[4], match[5], match[6] ?? '00'];
  const wall = Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second));
  const read = new Date(wall);
  // `Date.UTC` rolls 30 February into March and hour 24 into the next day: such an input is not a time anyone chose.
  if (
    read.getUTCFullYear() !== Number(year) || read.getUTCMonth() + 1 !== Number(month) || read.getUTCDate() !== Number(day) ||
    read.getUTCHours() !== Number(hour) || read.getUTCMinutes() !== Number(minute) || read.getUTCSeconds() !== Number(second)
  ) return undefined;
  const timeZone = pickerZone(zoneName);
  // The offset depends on the instant and the instant on the offset: a second reading settles it across a clock change.
  let offset = offsetMinutes(wall, timeZone);
  offset = offsetMinutes(wall - offset * 60_000, timeZone);
  const ahead = Math.abs(offset);
  return `${year}-${month}-${day}T${hour}:${minute}:${second}${offset < 0 ? '-' : '+'}${pad(Math.floor(ahead / 60))}:${pad(ahead % 60)}`;
}
