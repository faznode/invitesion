/**
 * Event dates and times in the event's own zone, whatever zone the server runs in (B-004, QA-002, AR-134).
 *
 * `startAt` / `endAt` are ISO strings with an offset (`detail-config.ts` requires `{ offset: true }`).
 * Shared zone rule (AR-134, Option B — use the configured venue clock):
 * 1. A matching foreign venue wins first so an overseas city sharing an Indonesian offset (e.g. Asia/Tokyo at +09:00)
 *    keeps its venue zone and UTC offset label rather than an Indonesian abbreviation.
 * 2. Explicit Indonesian offsets (+07:00 WIB, +08:00 WITA, +09:00 WIT) keep their own zone for local and mixed-zone
 *    schedules.
 * 3. UTC ("Z") and any non-Indonesian offset (including one saved under an earlier foreign venue) convert the stored
 *    instant to the configured venue timezone (`namedTimeZone(fallbackZone)`), or Asia/Jakarta when none is configured.
 */

export const INDONESIAN_ZONES = {
  'Asia/Jakarta': 'WIB',
  'Asia/Makassar': 'WITA',
  'Asia/Jayapura': 'WIT',
  'Asia/Pontianak': 'WIB',
} as const;

export type IndonesianZone = keyof typeof INDONESIAN_ZONES;

export const DEFAULT_EVENT_ZONE: IndonesianZone = 'Asia/Jakarta';

const ZONE_BY_OFFSET: Record<string, IndonesianZone> = {
  '+07:00': 'Asia/Jakarta',
  '+08:00': 'Asia/Makassar',
  '+09:00': 'Asia/Jayapura',
};

type Resolved = { date: Date; timeZone: string; label: string };

export function isIndonesianZone(value: string | null | undefined): value is IndonesianZone {
  return Boolean(value) && Object.prototype.hasOwnProperty.call(INDONESIAN_ZONES, value as string);
}

/** The Indonesian zone an ISO value's offset names (+07:00 WIB, +08:00 WITA, +09:00 WIT), or null for any other value. */
export function indonesianZoneOf(value: string | null | undefined): IndonesianZone | null {
  const offset = value?.match(/([+-]\d{2}):?(\d{2})$/);
  return offset ? (ZONE_BY_OFFSET[`${offset[1]}:${offset[2]}`] ?? null) : null;
}

const knownZones = new Map<string, string>();

/** The former free-text setting accepted three local abbreviations. Other short names are ambiguous. */
export function namedTimeZone(name?: string | null): string | undefined {
  const zone = name?.trim();
  if (!zone || zone.length > 64) return;
  if (isIndonesianZone(zone)) return zone;
  switch (zone.toUpperCase()) {
    case 'WIB': return 'Asia/Jakarta';
    case 'WITA': return 'Asia/Makassar';
    case 'WIT': return 'Asia/Jayapura';
    case 'UTC': return 'UTC';
  }
  if (!/^[A-Za-z]+\/[A-Za-z_0-9+-]+(?:\/[A-Za-z_0-9+-]+)?$/.test(zone)) return;
  const cached = knownZones.get(zone);
  if (cached) return cached;
  try {
    const canonical = new Intl.DateTimeFormat('en', { timeZone: zone }).resolvedOptions().timeZone;
    if (knownZones.size >= 512) knownZones.clear();
    knownZones.set(zone, canonical);
    return canonical;
  } catch {
    return;
  }
}

export function eventZoneLabel(zone: string) {
  return isIndonesianZone(zone) ? INDONESIAN_ZONES[zone] : zone.replaceAll('_', ' ');
}

/** A foreign venue can share an Indonesian offset; match it before Indonesian offsets claim the timestamp. */
export function matchingInternationalZone(value?: string | null, zoneName?: string | null): string | undefined {
  const zone = namedTimeZone(zoneName);
  if (!zone || isIndonesianZone(zone) || !value) return;
  const instant = new Date(value);
  if (Number.isNaN(instant.valueOf())) return;
  if (value.endsWith('Z')) return zone;
  const offset = value.match(/([+-]\d\d):?(\d\d)$/);
  if (offset && zoneOffset(instant, zone) === `${offset[1]}:${offset[2]}`) return zone;
}

/**
 * The single display and editing zone for an event timestamp (AR-134, Option B):
 * matching foreign venue -> explicit Indonesian offset -> configured venue clock -> Asia/Jakarta.
 */
export function resolveEventZone(value?: string | null, venueZone?: string | null): string {
  return matchingInternationalZone(value, venueZone) ?? indonesianZoneOf(value) ?? namedTimeZone(venueZone) ?? DEFAULT_EVENT_ZONE;
}

function zoneOffset(date: Date, zone: string): string {
  const part = formatter(zone, 'offset', 'en-GB').formatToParts(date).find((item) => item.type === 'timeZoneName');
  return part?.value.slice(3) || '+00:00';
}

function resolve(value: string | undefined | null, fallbackZone?: string | null): Resolved | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const timeZone = resolveEventZone(value, fallbackZone);
  const label = isIndonesianZone(timeZone) ? INDONESIAN_ZONES[timeZone] : `UTC${zoneOffset(date, timeZone)}`;
  return { date, timeZone, label };
}

const FORMATS = {
  dateLong: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
  monthShort: { month: 'short' },
  time24: { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
  offset: { timeZoneName: 'longOffset' },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

const formatters = new Map<string, Intl.DateTimeFormat>();

/**
 * One shared formatter per zone and format. Building an `Intl.DateTimeFormat` costs far more than using one, and the
 * guest page formats every event several times per view (≈ 8 % of the page's server CPU in the s21 profile). Instances
 * hold only locale and options, so sharing them across requests shares no request data. Cache by resolved zone,
 * not by the free-text setting.
 */
function formatter(timeZone: string, format: keyof typeof FORMATS, locale: string): Intl.DateTimeFormat {
  const key = `${locale}|${timeZone}|${format}`;
  let shared = formatters.get(key);
  if (!shared) {
    shared = new Intl.DateTimeFormat(locale, { timeZone, ...FORMATS[format] });
    formatters.set(key, shared);
  }
  return shared;
}

/**
 * "Sabtu, 21 November 2026" (or "Saturday 21 November 2026" with `en-GB`, G-018) in the event's zone, or null for a
 * missing / invalid value.
 */
export function formatEventDate(value?: string | null, fallbackZone?: string | null, locale = 'en-GB'): string | null {
  const resolved = resolve(value, fallbackZone);
  if (!resolved) return null;
  return formatter(resolved.timeZone, 'dateLong', locale).format(resolved.date);
}

export type EventDateParts = { weekday: string; day: string; month: string; monthShort: string; year: string };

/** Weekday, day, month and year in the event's zone, for date tiles; null for a missing / invalid value. */
export function eventDateParts(value?: string | null, fallbackZone?: string | null, locale = 'en-GB'): EventDateParts | null {
  const resolved = resolve(value, fallbackZone);
  if (!resolved) return null;
  const parts = (format: keyof typeof FORMATS) =>
    Object.fromEntries(formatter(resolved.timeZone, format, locale).formatToParts(resolved.date).map((part) => [part.type, part.value]));
  const long = parts('dateLong');
  return { weekday: long.weekday, day: long.day, month: long.month, monthShort: parts('monthShort').month.replace('.', ''), year: long.year };
}

/** "08.00 WIB" ("08:00 WIB" with `en-GB`) in the event's zone, or null for a missing / invalid value. */
export function formatEventTime(value?: string | null, fallbackZone?: string | null, locale = 'en-GB'): string | null {
  const resolved = resolve(value, fallbackZone);
  if (!resolved) return null;
  return `${formatter(resolved.timeZone, 'time24', locale).format(resolved.date)} ${resolved.label}`;
}
