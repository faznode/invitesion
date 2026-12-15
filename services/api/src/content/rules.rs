//! B-035: the decision every content write makes under the invitation's row lock, the port of
//! `lib/invitation/content-rules.ts` with D-040's reference rule (`media-ownership.ts`, `image-url.ts`) and the theme
//! rule (`theme-entitlement.ts`: B-041, with B-036's switch within the tier, D-054). Parity:
//! `contracts/vectors/content-rules.json` (`tests/content_vectors.rs`).
//!
//! Order: a stale base is refused before the content is judged, then the design lock (step B.6, the port of
//! `designLockIssues` in `design-lock.ts`), then the schedule (an event ends after it starts, the port of
//! `scheduleIssues` in `schedule-rules.ts`), then references, then the theme. The version is
//! `max(invitation_versions.version_no)` for the invitation, 0 without a row.

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::problem::ProblemIssue;
use crate::rsvp::js::date_parse_ms;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Tier {
    Standard,
    Premium,
}

/// What every guest page renders when its palette is missing or unknown; never Premium.
pub const FALLBACK_PALETTE_ID: &str = "ivory";

/// Every registered palette (`palettes.ts`) and the tier it needs: Standard for the fallback and any palette a free catalog
/// theme uses (`templates.ts`), Premium otherwise. The vectors carry the TypeScript registry, so a palette added there
/// fails this crate's suite until it is added here.
pub const PALETTES: &[(&str, Tier)] = &[
    ("ivory", Tier::Standard),
    ("rose-gold", Tier::Standard),
    ("confetti", Tier::Standard),
    ("sage", Tier::Standard),
    ("sand", Tier::Standard),
    ("slate", Tier::Standard),
    ("midnight", Tier::Premium),
    ("terracotta", Tier::Standard),
    ("orchid", Tier::Premium),
    ("emerald", Tier::Standard),
    ("dusk", Tier::Standard),
    ("mocha", Tier::Standard),
    ("ocean", Tier::Standard),
    ("blossom", Tier::Premium),
    ("gold-noir", Tier::Premium),
    ("lavender", Tier::Standard),
    ("mint", Tier::Standard),
    ("sunshine", Tier::Standard),
];

pub fn palette_tier(palette_id: &str) -> Option<Tier> {
    PALETTES.iter().find(|(id, _)| *id == palette_id).map(|(_, tier)| *tier)
}

/// B-036 (D-054): every catalog theme (`templates.ts`, by catalog id, not a `templates` row id) and the tier it needs:
/// free themes are Standard, premium and signature themes Premium (`template-sync.ts`: `is_premium = tier !== 'free'`).
/// Catalog order. The vectors carry the TypeScript catalog, so a theme added there fails this crate's suite until it is
/// added here.
pub const TEMPLATES: &[(i32, Tier)] = &[
    (101, Tier::Premium),
    (102, Tier::Premium),
    (103, Tier::Standard),
    (104, Tier::Premium),
    (105, Tier::Premium),
    (106, Tier::Premium),
    (107, Tier::Standard),
    (108, Tier::Premium),
    (109, Tier::Premium),
    (110, Tier::Premium),
    (138, Tier::Standard),
    (139, Tier::Premium),
    (140, Tier::Premium),
    (141, Tier::Standard),
    (142, Tier::Premium),
    (111, Tier::Standard),
    (112, Tier::Premium),
    (143, Tier::Standard),
    (144, Tier::Premium),
    (113, Tier::Standard),
    (114, Tier::Premium),
    (115, Tier::Standard),
    (116, Tier::Standard),
    (117, Tier::Premium),
    (118, Tier::Standard),
    (119, Tier::Premium),
    (145, Tier::Standard),
    (120, Tier::Standard),
    (121, Tier::Standard),
    (122, Tier::Premium),
    (123, Tier::Standard),
    (124, Tier::Standard),
    (146, Tier::Premium),
    (125, Tier::Standard),
    (126, Tier::Premium),
    (127, Tier::Standard),
    (128, Tier::Standard),
    (129, Tier::Premium),
    (130, Tier::Standard),
    (131, Tier::Premium),
    (132, Tier::Standard),
    (133, Tier::Standard),
    (134, Tier::Premium),
    (147, Tier::Standard),
    (135, Tier::Standard),
    (136, Tier::Premium),
    (137, Tier::Premium),
    (148, Tier::Standard),
    (149, Tier::Standard),
    (150, Tier::Standard),
    (151, Tier::Premium),
    (152, Tier::Standard),
    (153, Tier::Standard),
    (154, Tier::Standard),
    (155, Tier::Premium),
    (156, Tier::Standard),
    (157, Tier::Standard),
    (158, Tier::Standard),
    (159, Tier::Premium),
    (160, Tier::Premium),
    (161, Tier::Premium),
    (162, Tier::Standard),
    (163, Tier::Premium),
    (164, Tier::Standard),
];

/// The tier a catalog theme needs, or none for an id the catalog does not know. A template id is any JSON number,
/// compared by value as JavaScript compares numbers, so `101.0` is theme 101 and `101.5` is no theme.
pub fn catalog_theme_tier(template_id: f64) -> Option<Tier> {
    TEMPLATES.iter().find(|(id, _)| f64::from(*id) == template_id).map(|(_, tier)| *tier)
}

/// Step B.3 (LK-03; ADR-O22): the catalog themes of excluded categories (`EXCLUDED_CATALOG_THEMES` in
/// `theme-entitlement.ts`), in catalog order. No write switches to one. The vectors carry the TypeScript list, so a
/// theme whose category becomes excluded or active fails this crate's suite until this list follows.
pub const EXCLUDED_TEMPLATES: &[i32] = &[120, 121, 122, 123, 124, 146, 132, 133, 134, 147, 149];

/// Whether a catalog id names a theme of an excluded category, compared as `catalog_theme_tier` compares ids.
pub fn is_excluded_catalog_theme(template_id: f64) -> bool {
    EXCLUDED_TEMPLATES.iter().any(|id| f64::from(*id) == template_id)
}

/// G-041: the section-order options every family contract declares (`family-manifest.ts`). The vectors carry the
/// TypeScript list, so an option added there fails this crate's suite until it is added here.
pub const SECTION_ORDERS: &[&str] = &["standard", "story-first", "photos-last"];

/// G-041: the font pairings over the families' two faces (`family-manifest.ts`), checked the same way.
pub const FONT_PAIRINGS: &[&str] = &["serif-display", "sans"];

/// A config's theme fields, read leniently: a template id is any JSON number (compared by value, as JavaScript compares
/// numbers), a palette id, section order or font pairing any string; anything else is absent.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct ThemeFields {
    pub template_id: Option<f64>,
    pub palette_id: Option<String>,
    pub section_order: Option<String>,
    pub font_pairing: Option<String>,
}

pub fn stored_theme_fields(config: &Value) -> ThemeFields {
    let Some(theme) = config.get("theme").filter(|theme| theme.is_object()) else { return ThemeFields::default() };
    let text = |key: &str| theme.get(key).and_then(Value::as_str).map(str::to_string);
    ThemeFields {
        template_id: theme.get("templateId").and_then(Value::as_f64),
        palette_id: text("paletteId"),
        section_order: text("sectionOrder"),
        font_pairing: text("fontPairing"),
    }
}

/// Fields a write sets to a new value; a cleared field is not a change.
pub fn changed_theme_fields(stored: &ThemeFields, next: &ThemeFields) -> ThemeFields {
    let changed = |stored: &Option<String>, next: &Option<String>| {
        next.clone().filter(|value| stored.as_deref() != Some(value.as_str()))
    };
    ThemeFields {
        template_id: next.template_id.filter(|id| stored.template_id != Some(*id)),
        palette_id: changed(&stored.palette_id, &next.palette_id),
        section_order: changed(&stored.section_order, &next.section_order),
        font_pairing: changed(&stored.font_pairing, &next.font_pairing),
    }
}

/// Whether the changed fields need the database lookup of the invitation's tier: only a Premium palette or theme does.
pub fn needs_tier_lookup(changed: &ThemeFields) -> bool {
    changed.palette_id.as_deref().and_then(palette_tier) == Some(Tier::Premium)
        || changed.template_id.and_then(catalog_theme_tier) == Some(Tier::Premium)
}

fn issue(path: &str, reason: &str) -> ProblemIssue {
    ProblemIssue { path: path.to_string(), reason: reason.to_string() }
}

/// B-036 (D-054): the catalog theme may be any the catalog knows within the entitled tier (a Premium theme needs a
/// Premium entitlement), except a theme of an excluded category (step B.3); a palette must be registered, and a Premium one needs a Premium entitlement. G-041: a section
/// order and a font pairing must be contract options (free in every tier). Issues come in that order. The purchased
/// theme (`invitations.template_id`) is not judged here: a switch never writes it.
pub fn theme_change_issues(changed: &ThemeFields, tier: Tier) -> Vec<ProblemIssue> {
    let mut issues = Vec::new();
    if let Some(id) = changed.template_id {
        match catalog_theme_tier(id) {
            None => issues.push(issue("theme.templateId", "unknown-template")),
            // Step B.3: excluded in every tier, so the answer never suggests an upgrade.
            Some(_) if is_excluded_catalog_theme(id) => issues.push(issue("theme.templateId", "excluded-template")),
            Some(Tier::Premium) if tier != Tier::Premium => issues.push(issue("theme.templateId", "premium-template")),
            Some(_) => {}
        }
    }
    if let Some(palette) = changed.palette_id.as_deref() {
        match palette_tier(palette) {
            None => issues.push(issue("theme.paletteId", "unknown-palette")),
            Some(Tier::Premium) if tier != Tier::Premium => issues.push(issue("theme.paletteId", "premium-palette")),
            Some(_) => {}
        }
    }
    if changed.section_order.as_deref().is_some_and(|order| !SECTION_ORDERS.contains(&order)) {
        issues.push(issue("theme.sectionOrder", "unknown-section-order"));
    }
    if changed.font_pairing.as_deref().is_some_and(|pairing| !FONT_PAIRINGS.contains(&pairing)) {
        issues.push(issue("theme.fontPairing", "unknown-font-pairing"));
    }
    issues
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum MediaKey {
    /// `/media/<id>/…`: an invitation's public upload.
    Invitation(i64),
    /// `/media/avatars/<id>/…`: a user's avatar, no invitation's.
    Avatar,
    /// `/media/protected/<id>/…` (D-040).
    Protected(i64),
}

/// `0` or up to 15 digits without a leading zero (`String(id)` never writes one).
fn invitation_id(text: &str) -> Option<i64> {
    let digits = text.bytes().all(|byte| byte.is_ascii_digit());
    let canonical = text == "0" || (!text.is_empty() && !text.starts_with('0') && text.len() <= 15);
    if digits && canonical { text.parse().ok() } else { None }
}

/// `<24 lowercase hex>.<png|jpg|webp|gif>`, the keys the upload route stores, and nothing else.
fn stored_file(text: &str) -> bool {
    let Some((name, extension)) = text.split_once('.') else { return false };
    name.len() == 24
        && name.bytes().all(|byte| byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte))
        && matches!(extension, "png" | "jpg" | "webp" | "gif")
}

/// The whole value as an upload key (the TypeScript rules' anchored patterns), or none.
fn media_key(value: &str) -> Option<MediaKey> {
    let rest = value.strip_prefix("/media/")?;
    let (kind, rest) = if let Some(rest) = rest.strip_prefix("avatars/") {
        (0, rest)
    } else if let Some(rest) = rest.strip_prefix("protected/") {
        (2, rest)
    } else {
        (1, rest)
    };
    let (id, file) = rest.split_once('/')?;
    let id = invitation_id(id)?;
    if !stored_file(file) {
        return None;
    }
    Some(match kind {
        0 => MediaKey::Avatar,
        1 => MediaKey::Invitation(id),
        _ => MediaKey::Protected(id),
    })
}

pub fn is_uploaded_media_path(value: &str) -> bool {
    matches!(media_key(value), Some(MediaKey::Invitation(_) | MediaKey::Avatar))
}

pub fn is_protected_media_path(value: &str) -> bool {
    matches!(media_key(value), Some(MediaKey::Protected(_)))
}

/// The invitation an upload belongs to (public or protected); none for avatars, absolute URLs and anything malformed.
pub fn media_path_invitation_id(value: &str) -> Option<i64> {
    match media_key(value) {
        Some(MediaKey::Invitation(id) | MediaKey::Protected(id)) => Some(id),
        _ => None,
    }
}

/// B-026 (D-047): the host's static QRIS image, a protected upload of this invitation on every event type.
pub const GIFT_QRIS_FIELD: &str = "gift.qrisImageUrl";

/// The event type's child-photo field (D-040), where a protected upload of this invitation may stand.
pub fn child_photo_field(event_type: &str) -> Option<&'static str> {
    match event_type {
        "birthday" => Some("birthdayPerson.photoUrl"),
        "aqiqah" | "khitanan" => Some("ceremonyProfile.photoUrl"),
        _ => None,
    }
}

struct Walk<'a> {
    invitation_id: i64,
    child_field: Option<&'static str>,
    touched: &'a [String],
    issues: Vec<ProblemIssue>,
}

impl Walk<'_> {
    fn visit(&mut self, value: &Value, path: &mut Vec<String>) {
        match value {
            Value::String(text) => {
                let first = path.first().map(String::as_str).unwrap_or_default();
                if !self.touched.iter().any(|section| section == first) {
                    return;
                }
                let at = path.join(".");
                if Some(at.as_str()) == self.child_field || at == GIFT_QRIS_FIELD {
                    let upload = is_uploaded_media_path(text) || is_protected_media_path(text);
                    if upload && media_path_invitation_id(text) != Some(self.invitation_id) {
                        self.issues.push(issue(&at, "not-this-invitation"));
                    }
                    return;
                }
                if is_protected_media_path(text) {
                    self.issues.push(issue(&at, "protected-outside-child-photo"));
                }
            }
            Value::Array(items) => {
                for (index, item) in items.iter().enumerate() {
                    path.push(index.to_string());
                    self.visit(item, path);
                    path.pop();
                }
            }
            Value::Object(entries) => {
                for (key, item) in entries {
                    path.push(key.clone());
                    self.visit(item, path);
                    path.pop();
                }
            }
            _ => {}
        }
    }
}

/// D-040 at save time, for the sections the save sent: a protected path only in this type's child-photo field or the gift's
/// QRIS image, naming this invitation; those two fields refuse another invitation's upload or an avatar. Sorted by path,
/// then rule, as the TypeScript writer returns them.
pub fn media_reference_issues(
    config: &Value,
    invitation_id: i32,
    event_type: &str,
    touched: &[String],
) -> Vec<ProblemIssue> {
    let mut walk = Walk {
        invitation_id: i64::from(invitation_id),
        child_field: child_photo_field(event_type),
        touched,
        issues: Vec::new(),
    };
    walk.visit(config, &mut Vec::new());
    let mut issues = walk.issues;
    issues.sort();
    issues
}

/// Step B.6 (AR-11, LK-20): the config fields that carry a template's design, as (section, key), in the order a refusal
/// names them (`LOCKED_DESIGN_PATHS` in `lib/invitation/design-lock.ts`). The vectors carry the TypeScript list, so a
/// path added there fails this crate's suite until it is added here.
pub const LOCKED_DESIGN_PATHS: &[(&str, &str)] = &[
    ("theme", "familyId"),
    ("theme", "sectionOrder"),
    ("theme", "fontPairing"),
    ("theme", "paletteId"),
    ("settings", "fontFamily"),
    ("gallery", "layout"),
];

/// The one reason a design refusal cites (`DESIGN_LOCK_REASON` in `design-lock.ts`).
pub const DESIGN_LOCK_REASON: &str = "design-locked";

/// The design families the content contract knows (`FAMILY_IDS` in `families.ts`), checked against the vectors.
pub const DESIGN_FAMILIES: &[&str] = &["gapura", "kartu", "riang", "lontar"];

/// Every catalog theme's own palette (`templates.ts`), in catalog order: what a switch to that theme may bring (B-036).
/// The vectors carry the TypeScript catalog, so a theme added there fails this crate's suite until it is added here.
pub const TEMPLATE_PALETTES: &[(i32, &str)] = &[
    (101, "ivory"),
    (102, "rose-gold"),
    (103, "sage"),
    (104, "midnight"),
    (105, "terracotta"),
    (106, "orchid"),
    (107, "sand"),
    (108, "gold-noir"),
    (109, "blossom"),
    (110, "emerald"),
    (138, "mint"),
    (139, "midnight"),
    (140, "sand"),
    (141, "terracotta"),
    (142, "blossom"),
    (111, "lavender"),
    (112, "mocha"),
    (143, "emerald"),
    (144, "ocean"),
    (113, "rose-gold"),
    (114, "terracotta"),
    (115, "confetti"),
    (116, "lavender"),
    (117, "midnight"),
    (118, "ocean"),
    (119, "blossom"),
    (145, "sunshine"),
    (120, "mint"),
    (121, "ocean"),
    (122, "sand"),
    (123, "mocha"),
    (124, "terracotta"),
    (146, "dusk"),
    (125, "ocean"),
    (126, "blossom"),
    (127, "dusk"),
    (128, "slate"),
    (129, "gold-noir"),
    (130, "sunshine"),
    (131, "slate"),
    (132, "mint"),
    (133, "emerald"),
    (134, "midnight"),
    (147, "mocha"),
    (135, "slate"),
    (136, "gold-noir"),
    (137, "ocean"),
    (148, "dusk"),
    (149, "sand"),
    (150, "mocha"),
    (151, "midnight"),
    (152, "terracotta"),
    (153, "slate"),
    (154, "ocean"),
    (155, "midnight"),
    (156, "sage"),
    (157, "dusk"),
    (158, "sage"),
    (159, "slate"),
    (160, "gold-noir"),
    (161, "gold-noir"),
    (162, "sunshine"),
    (163, "midnight"),
    (164, "terracotta"),
];

/// The palette a catalog theme brings, or none for an id the catalog does not know (compared by value, as JavaScript
/// compares numbers).
pub fn catalog_theme_palette(template_id: f64) -> Option<&'static str> {
    TEMPLATE_PALETTES.iter().find(|(id, _)| f64::from(*id) == template_id).map(|(_, palette)| *palette)
}

/// A locked field as the content contract reads it: text, or unset. A value that is not text, an empty one and a design
/// family the contract no longer knows all read as unset (`lockedValue` in `design-lock.ts`), so a save is never refused
/// for a design value the host did not touch.
fn locked_value<'a>(config: &'a Value, section: &str, key: &str) -> Option<&'a str> {
    let value = config.get(section).filter(|value| value.is_object())?.get(key)?.as_str()?;
    let unknown_family = section == "theme" && key == "familyId" && !DESIGN_FAMILIES.contains(&value);
    if value.is_empty() || unknown_family { None } else { Some(value) }
}

/// Step B.6: the locked paths a write would change, judged on the two whole configs. The design a write stores must be
/// the stored design, whatever sections the save sent, so setting, changing and clearing a locked field are all refused.
/// The one exception: a switch to another catalog theme may bring that theme's own palette (B-036). The port of
/// `designLockIssues` (`design-lock.ts`); issues come in the order of `LOCKED_DESIGN_PATHS`.
pub fn design_lock_issues(stored: &Value, next: &Value) -> Vec<ProblemIssue> {
    let template = |config: &Value| {
        config
            .get("theme")
            .filter(|theme| theme.is_object())
            .and_then(|theme| theme.get("templateId"))
            .and_then(Value::as_f64)
    };
    let next_template = template(next);
    let switching = next_template.is_some() && next_template != template(stored);
    LOCKED_DESIGN_PATHS
        .iter()
        .filter(|(section, key)| {
            let after = locked_value(next, section, key);
            if after == locked_value(stored, section, key) {
                return false;
            }
            let own_palette = *section == "theme"
                && *key == "paletteId"
                && switching
                && after.is_some()
                && after == next_template.and_then(catalog_theme_palette);
            !own_palette
        })
        .map(|(section, key)| issue(&format!("{section}.{key}"), DESIGN_LOCK_REASON))
        .collect()
}

/// The one reason a schedule refusal cites (`SCHEDULE_REASON` in `schedule-rules.ts`).
pub const SCHEDULE_REASON: &str = "end-not-after-start";

/// An event ends after it starts: for the events a save sent, every event whose `startAt` and `endAt` both name an
/// instant (`date_parse_ms`: what the schema accepts and V8 reads) and whose end is not later, to the millisecond. A
/// time that names no instant is the schema's to refuse, not this rule's. The port of `scheduleIssues`
/// (`schedule-rules.ts`); issues come in the order of the events.
pub fn schedule_issues(config: &Value, touched: &[String]) -> Vec<ProblemIssue> {
    if !touched.iter().any(|section| section == "events") {
        return Vec::new();
    }
    let Some(events) = config.get("events").and_then(Value::as_array) else { return Vec::new() };
    let mut issues = Vec::new();
    for (index, event) in events.iter().enumerate() {
        let instant = |key: &str| event.get(key).and_then(Value::as_str).and_then(date_parse_ms);
        if let (Some(start), Some(end)) = (instant("startAt"), instant("endAt"))
            && end <= start
        {
            issues.push(issue(&format!("events.{index}.endAt"), SCHEDULE_REASON));
        }
    }
    issues
}

/// AR-55: optional RSVP fields a section save may explicitly clear by sending `null`.
pub const CLEARABLE_RSVP_FIELDS: &[&str] = &["deadline", "maxGuestsPerRsvp"];

/// Deep-merge a partial detail update into an existing config, matching TypeScript `mergeDetailConfig`
/// (`lib/invitation/detail-config.ts`). Objects merge recursively; arrays and scalars replace wholesale; `null`
/// explicitly clears (removes) the key so the merged object holds no such property (AR-55).
pub fn merge_detail_config(current: &Value, patch: &Value) -> Value {
    let mut base = current.as_object().cloned().unwrap_or_default();
    let Some(entries) = patch.as_object() else {
        return Value::Object(base);
    };
    for (key, value) in entries {
        match value {
            Value::Null => {
                base.remove(key);
            }
            Value::Object(_) => {
                let merged = merge_detail_config(base.get(key).unwrap_or(&Value::Null), value);
                base.insert(key.clone(), merged);
            }
            _ => {
                base.insert(key.clone(), value.clone());
            }
        }
    }
    Value::Object(base)
}

/// AR-55: removes `null` clear sentinels for optional RSVP fields so a direct API write cannot persist `null`
/// instead of omitting the key.
pub fn strip_cleared_optional_fields(config: &Value) -> Value {
    let Some(root) = config.as_object() else {
        return config.clone();
    };
    let Some(rsvp) = root.get("rsvp").and_then(Value::as_object) else {
        return config.clone();
    };
    if !CLEARABLE_RSVP_FIELDS.iter().any(|key| rsvp.get(*key).is_some_and(Value::is_null)) {
        return config.clone();
    }
    let mut next_rsvp = rsvp.clone();
    for key in CLEARABLE_RSVP_FIELDS {
        if next_rsvp.get(*key).is_some_and(Value::is_null) {
            next_rsvp.remove(*key);
        }
    }
    let mut next_root = root.clone();
    next_root.insert("rsvp".to_string(), Value::Object(next_rsvp));
    Value::Object(next_root)
}

/// One write as the decision sees it, under the lock. The purchased theme is not an input: the writer reads it only for
/// the tier lookup (D-054).
pub struct ContentWriteInput<'a> {
    pub invitation_id: i32,
    pub event_type: &'a str,
    pub stored_config: &'a Value,
    pub config: &'a Value,
    pub touched_sections: &'a [String],
    pub base_version: i32,
    pub current_version: i32,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ContentDecision {
    Conflict {
        current_version: i32,
    },
    /// Step B.6: a locked design path would change.
    Design(Vec<ProblemIssue>),
    /// An event's end is not after its start (`schedule_issues`).
    Schedule(Vec<ProblemIssue>),
    Media(Vec<ProblemIssue>),
    Theme(Vec<ProblemIssue>),
    Write {
        next_version: i32,
    },
}

/// The theme fields a write changes; empty unless the save sent its theme.
pub fn theme_change_of(input: &ContentWriteInput<'_>) -> ThemeFields {
    if !input.touched_sections.iter().any(|section| section == "theme") {
        return ThemeFields::default();
    }
    changed_theme_fields(&stored_theme_fields(input.stored_config), &stored_theme_fields(input.config))
}

/// Whether the decision needs the invitation's tier from the database: only a changed Premium palette or theme does.
pub fn content_needs_tier(input: &ContentWriteInput<'_>) -> bool {
    needs_tier_lookup(&theme_change_of(input))
}

/// D-040's references, then the theme entitlement: the checks a creation shares with a save (`creation.rs`). A creation
/// has no stored design, so the design lock is not among them.
pub fn reference_and_theme_refusal(input: &ContentWriteInput<'_>, tier: Tier) -> Option<ContentDecision> {
    let media = media_reference_issues(input.config, input.invitation_id, input.event_type, input.touched_sections);
    if !media.is_empty() {
        return Some(ContentDecision::Media(media));
    }
    let theme = theme_change_issues(&theme_change_of(input), tier);
    if !theme.is_empty() {
        return Some(ContentDecision::Theme(theme));
    }
    None
}

pub fn content_decision(input: &ContentWriteInput<'_>, tier: Tier) -> ContentDecision {
    if input.base_version != input.current_version {
        return ContentDecision::Conflict { current_version: input.current_version };
    }
    // Step B.6: the design lock, on every save and every locked path, whatever sections the save sent.
    let locked = design_lock_issues(input.stored_config, input.config);
    if !locked.is_empty() {
        return ContentDecision::Design(locked);
    }
    // An event ends after it starts: judged on the events this save sent, before anything that needs the tier.
    let schedule = schedule_issues(input.config, input.touched_sections);
    if !schedule.is_empty() {
        return ContentDecision::Schedule(schedule);
    }
    reference_and_theme_refusal(input, tier)
        .unwrap_or(ContentDecision::Write { next_version: input.current_version.saturating_add(1) })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn upload_keys_follow_the_stored_grammar_exactly() {
        let hex = "0123456789abcdef01234567";
        assert_eq!(media_key(&format!("/media/7/{hex}.png")), Some(MediaKey::Invitation(7)));
        assert_eq!(media_key(&format!("/media/protected/7/{hex}.jpg")), Some(MediaKey::Protected(7)));
        assert_eq!(media_key(&format!("/media/avatars/7/{hex}.webp")), Some(MediaKey::Avatar));
        for bad in [
            format!("/media/07/{hex}.png"),
            format!("/media/7/{hex}.jpeg"),
            format!("/media/7/{hex}.png\n"),
            format!("/media/7/{}.png", hex.to_uppercase()),
            format!("/media/avatars/protected/7/{hex}.png"),
            format!("/media/1234567890123456/{hex}.png"),
            "/media/".to_string(),
        ] {
            assert_eq!(media_key(&bad), None, "{bad:?}");
        }
    }

    #[test]
    fn a_stale_base_is_refused_before_anything_else() {
        let config = serde_json::json!({ "couple": { "bride": { "photoUrl": "/media/protected/7/0123456789abcdef01234567.png" } } });
        let touched = vec!["couple".to_string()];
        let input = ContentWriteInput {
            invitation_id: 7,
            event_type: "wedding",
            stored_config: &Value::Null,
            config: &config,
            touched_sections: &touched,
            base_version: 2,
            current_version: 3,
        };
        assert_eq!(content_decision(&input, Tier::Standard), ContentDecision::Conflict { current_version: 3 });
    }
}
