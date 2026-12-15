//! AR-134 (Option B — use the configured venue clock): shared event-time zone resolution and formatting rules,
//! matching `lib/invitation/event-time.ts`, `lib/invitation/datetime-local.ts`, `lib/invitation/calendar.ts`,
//! and `lib/invitation/host-analytics.ts`.
//!
//! Priority for an ISO timestamp with offset or `Z`:
//! 1. A matching foreign venue wins first so an overseas city sharing an Indonesian offset (e.g. `Asia/Tokyo` at
//!    `+09:00`) keeps its venue zone and `UTC±HH:MM` label rather than an Indonesian abbreviation.
//! 2. An explicit Indonesian offset (`+07:00` WIB, `+08:00` WITA, `+09:00` WIT) keeps its own zone on local and
//!    mixed-zone schedules.
//! 3. UTC (`Z`) and any non-Indonesian offset (including one saved under an earlier foreign venue) convert the stored
//!    instant to the configured venue clock, falling back to `Asia/Jakarta` (WIB) when none is configured.

use time::{OffsetDateTime, UtcOffset};

use crate::rsvp::js::date_parse_ms;

/// The default venue zone when none is configured or the saved setting is unrecognized.
pub const DEFAULT_EVENT_ZONE: &str = "Asia/Jakarta";

/// The three Indonesian civil time zones and their fixed UTC offsets (no DST).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum IndonesianZone {
    /// `Asia/Jakarta` and `Asia/Pontianak` (UTC+07:00).
    Wib,
    /// `Asia/Makassar` and legacy alias `Asia/Ujung_Pandang` (UTC+08:00).
    Wita,
    /// `Asia/Jayapura` (UTC+09:00).
    Wit,
}

impl IndonesianZone {
    /// Canonical IANA zone name for the offset.
    pub const fn canonical_name(self) -> &'static str {
        match self {
            Self::Wib => "Asia/Jakarta",
            Self::Wita => "Asia/Makassar",
            Self::Wit => "Asia/Jayapura",
        }
    }

    /// Public abbreviation rendered on guest pages, editor pickers, and reports.
    pub const fn label(self) -> &'static str {
        match self {
            Self::Wib => "WIB",
            Self::Wita => "WITA",
            Self::Wit => "WIT",
        }
    }

    /// Fixed minutes ahead of UTC.
    pub const fn offset_minutes(self) -> i32 {
        match self {
            Self::Wib => 7 * 60,
            Self::Wita => 8 * 60,
            Self::Wit => 9 * 60,
        }
    }

    /// Maps an explicit UTC offset in minutes (`+420`, `+480`, `+540`) to its Indonesian zone.
    pub const fn from_offset_minutes(minutes: i32) -> Option<Self> {
        match minutes {
            420 => Some(Self::Wib),
            480 => Some(Self::Wita),
            540 => Some(Self::Wit),
            _ => None,
        }
    }
}

/// A validated configured venue clock (`eventOperations.timezone`).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum VenueZone {
    /// An Indonesian zone (keeping `Asia/Pontianak` distinct when configured explicitly).
    Indonesian { zone: IndonesianZone, iana_name: &'static str },
    /// `UTC` or a non-Indonesian IANA zone paired with its civil UTC offset at the event's instant.
    International { iana_name: String, offset_minutes: i32 },
}

impl VenueZone {
    /// Canonical IANA zone name.
    pub fn iana_name(&self) -> &str {
        match self {
            Self::Indonesian { iana_name, .. } => iana_name,
            Self::International { iana_name, .. } => iana_name,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum StoredOffset {
    UtcZ,
    FixedMinutes(i32),
}

/// Resolved wall-clock representation of an event timestamp across guest page, editor picker, calendar, and reports.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ResolvedEventTime {
    pub zone: String,
    pub offset_minutes: i32,
    pub label: String,
    pub utc_instant_ms: i64,
    pub ics_utc: String,
    pub local_date: String,
    pub datetime_local: String,
    pub time_24: String,
    pub formatted_time: String,
}

/// Parses an Indonesian venue setting (canonical name, alias, or legacy abbreviation) or `UTC`.
/// Returns `None` for empty, oversized (> 64 bytes), ambiguous (`CST`, `GMT`), raw-offset (`-07:00`), or other names.
pub fn parse_indonesian_or_utc_venue(raw: Option<&str>) -> Option<VenueZone> {
    let trimmed = raw?.trim();
    if trimmed.is_empty() || trimmed.len() > 64 {
        return None;
    }
    if trimmed.eq_ignore_ascii_case("wib") || trimmed.eq_ignore_ascii_case("asia/jakarta") {
        return Some(VenueZone::Indonesian { zone: IndonesianZone::Wib, iana_name: "Asia/Jakarta" });
    }
    if trimmed.eq_ignore_ascii_case("asia/pontianak") {
        return Some(VenueZone::Indonesian { zone: IndonesianZone::Wib, iana_name: "Asia/Pontianak" });
    }
    if trimmed.eq_ignore_ascii_case("wita")
        || trimmed.eq_ignore_ascii_case("asia/makassar")
        || trimmed.eq_ignore_ascii_case("asia/ujung_pandang")
    {
        return Some(VenueZone::Indonesian { zone: IndonesianZone::Wita, iana_name: "Asia/Makassar" });
    }
    if trimmed.eq_ignore_ascii_case("wit") || trimmed.eq_ignore_ascii_case("asia/jayapura") {
        return Some(VenueZone::Indonesian { zone: IndonesianZone::Wit, iana_name: "Asia/Jayapura" });
    }
    if trimmed.eq_ignore_ascii_case("utc") {
        return Some(VenueZone::International { iana_name: "UTC".to_owned(), offset_minutes: 0 });
    }
    None
}

fn parse_stored_offset(value: &str) -> Option<StoredOffset> {
    if value.ends_with('Z') {
        return Some(StoredOffset::UtcZ);
    }
    let bytes = value.as_bytes();
    let len = bytes.len();
    let (sign_idx, hour_idx, min_idx) = if len >= 6 && bytes.get(len - 3) == Some(&b':') {
        (len - 6, len - 5, len - 2)
    } else if len >= 5 {
        (len - 5, len - 4, len - 2)
    } else {
        return None;
    };
    let sign = match bytes.get(sign_idx)? {
        b'+' => 1_i32,
        b'-' => -1_i32,
        _ => return None,
    };
    let two_digits = |idx: usize| -> Option<i32> {
        let hi = bytes.get(idx)?.checked_sub(b'0').filter(|digit| *digit <= 9)?;
        let lo = bytes.get(idx + 1)?.checked_sub(b'0').filter(|digit| *digit <= 9)?;
        Some(i32::from(hi) * 10 + i32::from(lo))
    };
    let hours = two_digits(hour_idx)?;
    let minutes = two_digits(min_idx)?;
    if hours > 23 || minutes > 59 {
        return None;
    }
    Some(StoredOffset::FixedMinutes(sign * (hours * 60 + minutes)))
}

/// The Indonesian zone named by an ISO timestamp's offset (`+07:00`, `+08:00`, `+09:00`), or `None` for any other.
pub fn indonesian_zone_of(stored: &str) -> Option<IndonesianZone> {
    match parse_stored_offset(stored)? {
        StoredOffset::UtcZ => None,
        StoredOffset::FixedMinutes(minutes) => IndonesianZone::from_offset_minutes(minutes),
    }
}

/// Formats an offset in minutes as `UTC±HH:MM` (matching `event-time.ts` `UTC${zoneOffset}`).
pub fn format_utc_offset(offset_minutes: i32) -> String {
    let sign = if offset_minutes < 0 { '-' } else { '+' };
    let abs = offset_minutes.unsigned_abs();
    format!("UTC{sign}{:02}:{:02}", abs / 60, abs % 60)
}

/// Resolves a schema-valid ISO timestamp (`startAt`/`endAt`/`deadline`) under the AR-134 Option B venue-clock rule.
/// Returns `None` when `stored` does not parse to a valid instant.
pub fn resolve_event_time(stored: &str, venue: Option<&VenueZone>) -> Option<ResolvedEventTime> {
    let utc_instant_ms = date_parse_ms(stored)?;
    let stored_offset = parse_stored_offset(stored)?;

    let (zone, offset_minutes, label) = match venue {
        // 1. Matching foreign venue wins first (including overseas zones sharing +07/+08/+09 or UTC Z).
        Some(VenueZone::International { iana_name, offset_minutes })
            if stored_offset == StoredOffset::UtcZ || stored_offset == StoredOffset::FixedMinutes(*offset_minutes) =>
        {
            (iana_name.clone(), *offset_minutes, format_utc_offset(*offset_minutes))
        }
        // 2. Explicit Indonesian offset keeps its own zone on local and mixed-zone schedules.
        _ => match stored_offset {
            StoredOffset::FixedMinutes(minutes) if IndonesianZone::from_offset_minutes(minutes).is_some() => {
                let indo = IndonesianZone::from_offset_minutes(minutes)?;
                (indo.canonical_name().to_owned(), indo.offset_minutes(), indo.label().to_owned())
            }
            // 3. UTC ("Z") and non-Indonesian offsets convert to the configured venue clock (default Asia/Jakarta).
            _ => match venue {
                Some(VenueZone::Indonesian { zone, iana_name }) => {
                    ((*iana_name).to_owned(), zone.offset_minutes(), zone.label().to_owned())
                }
                Some(VenueZone::International { iana_name, offset_minutes }) => {
                    (iana_name.clone(), *offset_minutes, format_utc_offset(*offset_minutes))
                }
                None => (
                    IndonesianZone::Wib.canonical_name().to_owned(),
                    IndonesianZone::Wib.offset_minutes(),
                    IndonesianZone::Wib.label().to_owned(),
                ),
            },
        },
    };

    let nanos = i128::from(utc_instant_ms).checked_mul(1_000_000)?;
    let utc = OffsetDateTime::from_unix_timestamp_nanos(nanos).ok()?;
    let offset_seconds = offset_minutes.checked_mul(60)?;
    let utc_offset = UtcOffset::from_whole_seconds(offset_seconds).ok()?;
    let local = utc.to_offset(utc_offset);

    let ics_utc = format!(
        "{:04}{:02}{:02}T{:02}{:02}{:02}Z",
        utc.year(),
        u8::from(utc.month()),
        utc.day(),
        utc.hour(),
        utc.minute(),
        utc.second()
    );
    let local_date = format!("{:04}-{:02}-{:02}", local.year(), u8::from(local.month()), local.day());
    let time_24 = format!("{:02}:{:02}", local.hour(), local.minute());
    let datetime_local = format!("{local_date}T{time_24}");
    let formatted_time = format!("{time_24} {label}");

    Some(ResolvedEventTime {
        zone,
        offset_minutes,
        label,
        utc_instant_ms,
        ics_utc,
        local_date,
        datetime_local,
        time_24,
        formatted_time,
    })
}

/// Host Insights report zone (`hostTimeZone` in `lib/invitation/host-analytics.ts`):
/// configured venue clock -> first recognizable Indonesian event offset -> `Asia/Jakarta`.
pub fn host_time_zone(configured_venue: Option<&VenueZone>, event_starts: &[&str]) -> String {
    if let Some(venue) = configured_venue {
        return venue.iana_name().to_owned();
    }
    for start in event_starts {
        if let Some(indo) = indonesian_zone_of(start) {
            return indo.canonical_name().to_owned();
        }
    }
    DEFAULT_EVENT_ZONE.to_owned()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn non_indonesian_offset_converts_to_configured_venue_clock() {
        let wit = parse_indonesian_or_utc_venue(Some("WIT")).expect("WIT parses");
        let resolved = resolve_event_time("2027-04-10T16:59:00+00:00", Some(&wit)).expect("resolves");
        assert_eq!(resolved.zone, "Asia/Jayapura");
        assert_eq!(resolved.local_date, "2027-04-11");
        assert_eq!(resolved.datetime_local, "2027-04-11T01:59");
        assert_eq!(resolved.formatted_time, "01:59 WIT");
        assert_eq!(resolved.ics_utc, "20270410T165900Z");
    }

    #[test]
    fn explicit_indonesian_offsets_and_matching_foreign_venues_are_preserved() {
        let wit = parse_indonesian_or_utc_venue(Some("WIT")).expect("WIT parses");
        let wib = resolve_event_time("2027-04-10T22:30:00+07:00", Some(&wit)).expect("resolves");
        assert_eq!(wib.zone, "Asia/Jakarta");
        assert_eq!(wib.formatted_time, "22:30 WIB");

        let tokyo = VenueZone::International { iana_name: "Asia/Tokyo".to_owned(), offset_minutes: 540 };
        let tokyo_time = resolve_event_time("2027-07-01T09:10:00+09:00", Some(&tokyo)).expect("resolves");
        assert_eq!(tokyo_time.zone, "Asia/Tokyo");
        assert_eq!(tokyo_time.formatted_time, "09:10 UTC+09:00");
    }

    #[test]
    fn unsupported_venue_names_are_rejected_and_fall_back_to_jakarta() {
        for raw in [None, Some(""), Some("   "), Some("CST"), Some("-07:00"), Some("+0700"), Some("GMT")] {
            assert_eq!(parse_indonesian_or_utc_venue(raw), None, "{raw:?}");
        }
        let resolved = resolve_event_time("2027-04-10T16:59:00+00:00", None).expect("resolves");
        assert_eq!(resolved.zone, "Asia/Jakarta");
        assert_eq!(resolved.formatted_time, "23:59 WIB");
    }
}
