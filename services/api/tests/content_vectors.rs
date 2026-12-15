//! B-035 parity: the content vectors the TypeScript suite runs (`tests/b035-content-rules.test.ts`), run here against the
//! Rust port: the palette registry, the catalog's theme tiers (B-036), the child-photo and QRIS fields, the upload-key
//! grammar and every decision, compared as the same JSON shapes.

use invitesion_api::content::rules::{
    self, ContentDecision, ContentWriteInput, Tier, content_decision, content_needs_tier, is_protected_media_path,
    is_uploaded_media_path, media_path_invitation_id,
};
use serde_json::{Value, json};

fn vectors() -> Value {
    serde_json::from_str(include_str!("../../../contracts/vectors/content-rules.json"))
        .expect("content-rules.json parses")
}

fn tier_name(tier: Tier) -> &'static str {
    match tier {
        Tier::Standard => "standard",
        Tier::Premium => "premium",
    }
}

#[test]
fn the_palette_registry_is_the_typescript_one() {
    let vectors = vectors();
    let expected: Vec<(String, String)> = vectors["palettes"]
        .as_array()
        .expect("palettes")
        .iter()
        .map(|pair| (pair[0].as_str().unwrap().to_string(), pair[1].as_str().unwrap().to_string()))
        .collect();
    let actual: Vec<(String, String)> =
        rules::PALETTES.iter().map(|(id, tier)| (id.to_string(), tier_name(*tier).to_string())).collect();
    assert_eq!(actual, expected);
    assert_eq!(vectors["fallbackPalette"], rules::FALLBACK_PALETTE_ID);
    assert_eq!(rules::palette_tier(rules::FALLBACK_PALETTE_ID), Some(Tier::Standard));
    assert_eq!(rules::palette_tier("neon"), None);
}

#[test]
fn the_catalog_theme_tiers_are_the_typescript_ones() {
    let expected: Vec<(i64, String)> = vectors()["templates"]
        .as_array()
        .expect("templates")
        .iter()
        .map(|pair| (pair[0].as_i64().unwrap(), pair[1].as_str().unwrap().to_string()))
        .collect();
    let actual: Vec<(i64, String)> =
        rules::TEMPLATES.iter().map(|(id, tier)| (i64::from(*id), tier_name(*tier).to_string())).collect();
    assert_eq!(actual, expected);
    assert_eq!(rules::catalog_theme_tier(103.0), Some(Tier::Standard));
    assert_eq!(rules::catalog_theme_tier(104.0), Some(Tier::Premium));
    assert_eq!(rules::catalog_theme_tier(103.5), None);
    assert_eq!(rules::catalog_theme_tier(5.0), None);
}

#[test]
fn the_excluded_catalog_themes_are_the_typescript_ones() {
    let expected: Vec<i64> = vectors()["excludedTemplates"]
        .as_array()
        .expect("excludedTemplates")
        .iter()
        .map(|id| id.as_i64().unwrap())
        .collect();
    let actual: Vec<i64> = rules::EXCLUDED_TEMPLATES.iter().map(|id| i64::from(*id)).collect();
    assert_eq!(actual, expected);
    assert!(!expected.is_empty(), "the catalog still holds themes of excluded categories");
    for id in rules::EXCLUDED_TEMPLATES {
        assert!(rules::catalog_theme_tier(f64::from(*id)).is_some(), "{id} is a catalog theme");
        assert!(rules::is_excluded_catalog_theme(f64::from(*id)));
    }
    assert!(!rules::is_excluded_catalog_theme(103.0));
    assert!(!rules::is_excluded_catalog_theme(5.0));
    assert!(!rules::is_excluded_catalog_theme(f64::from(rules::EXCLUDED_TEMPLATES[0]) + 0.5));
}

#[test]
fn the_layout_choices_are_the_typescript_ones() {
    let vectors = vectors();
    let list = |key: &str| -> Vec<String> {
        vectors[key].as_array().expect(key).iter().map(|value| value.as_str().unwrap().to_string()).collect()
    };
    assert_eq!(rules::SECTION_ORDERS.iter().map(|id| id.to_string()).collect::<Vec<_>>(), list("sectionOrders"));
    assert_eq!(rules::FONT_PAIRINGS.iter().map(|id| id.to_string()).collect::<Vec<_>>(), list("fontPairings"));
}

/// Step B.6: the locked paths, the reason, the design families and each catalog theme's own palette.
#[test]
fn the_design_lock_lists_are_the_typescript_ones() {
    let vectors = vectors();
    let list = |key: &str| -> Vec<String> {
        vectors[key].as_array().expect(key).iter().map(|value| value.as_str().unwrap().to_string()).collect()
    };
    let paths: Vec<String> =
        rules::LOCKED_DESIGN_PATHS.iter().map(|(section, key)| format!("{section}.{key}")).collect();
    assert_eq!(paths, list("lockedDesignPaths"));
    assert_eq!(vectors["designLockReason"], rules::DESIGN_LOCK_REASON);
    assert_eq!(rules::DESIGN_FAMILIES.iter().map(|id| id.to_string()).collect::<Vec<_>>(), list("designFamilies"));
    let expected: Vec<(i64, String)> = vectors["templatePalettes"]
        .as_array()
        .expect("templatePalettes")
        .iter()
        .map(|pair| (pair[0].as_i64().unwrap(), pair[1].as_str().unwrap().to_string()))
        .collect();
    let actual: Vec<(i64, String)> =
        rules::TEMPLATE_PALETTES.iter().map(|(id, palette)| (i64::from(*id), palette.to_string())).collect();
    assert_eq!(actual, expected);
    assert_eq!(rules::catalog_theme_palette(103.0), Some("sage"));
    assert_eq!(rules::catalog_theme_palette(103.5), None);
    assert_eq!(rules::catalog_theme_palette(5.0), None);
}

/// The schedule rule's one reason, and at least one refusal and one save that carry an end time, so the rule is run.
#[test]
fn the_schedule_reason_is_the_typescript_one() {
    let vectors = vectors();
    assert_eq!(vectors["scheduleReason"], rules::SCHEDULE_REASON);
    let decisions = vectors["decisions"].as_array().expect("decisions");
    let refused = decisions.iter().filter(|case| case["expect"]["kind"] == "schedule").count();
    assert!(refused >= 6, "the schedule rule is covered ({refused} refusals)");
}

#[test]
fn the_child_photo_fields_and_the_qris_field_are_the_typescript_ones() {
    let vectors = vectors();
    for (event_type, field) in vectors["childPhotoFields"].as_object().expect("childPhotoFields") {
        assert_eq!(rules::child_photo_field(event_type), field.as_str(), "{event_type}");
    }
    assert_eq!(vectors["giftQrisField"], rules::GIFT_QRIS_FIELD);
}

#[test]
fn upload_keys_follow_the_typescript_patterns() {
    for sample in vectors()["mediaPaths"].as_array().expect("mediaPaths") {
        let value = sample["value"].as_str().unwrap();
        assert_eq!(is_uploaded_media_path(value), sample["uploaded"].as_bool().unwrap(), "uploaded {value:?}");
        assert_eq!(is_protected_media_path(value), sample["protected"].as_bool().unwrap(), "protected {value:?}");
        assert_eq!(media_path_invitation_id(value), sample["invitation"].as_i64(), "invitation {value:?}");
    }
}

fn decision_json(decision: ContentDecision) -> Value {
    match decision {
        ContentDecision::Conflict { current_version } => {
            json!({ "kind": "conflict", "currentVersion": current_version })
        }
        ContentDecision::Design(issues) => json!({ "kind": "design", "issues": issues }),
        ContentDecision::Schedule(issues) => json!({ "kind": "schedule", "issues": issues }),
        ContentDecision::Media(issues) => json!({ "kind": "media", "issues": issues }),
        ContentDecision::Theme(issues) => json!({ "kind": "theme", "issues": issues }),
        ContentDecision::Write { next_version } => json!({ "kind": "write", "nextVersion": next_version }),
    }
}

#[test]
fn every_decision_matches_the_typescript_writer() {
    let vectors = vectors();
    let decisions = vectors["decisions"].as_array().expect("decisions");
    assert!(decisions.len() >= 30, "the vectors cover the rules ({} cases)", decisions.len());
    for case in decisions {
        let name = case["name"].as_str().unwrap_or("?");
        let input = &case["input"];
        let touched: Vec<String> = input["touchedSections"]
            .as_array()
            .expect("touchedSections")
            .iter()
            .map(|section| section.as_str().unwrap().to_string())
            .collect();
        let int = |key: &str| i32::try_from(input[key].as_i64().unwrap_or_else(|| panic!("{name}: {key}"))).unwrap();
        let write = ContentWriteInput {
            invitation_id: int("invitationId"),
            event_type: input["eventType"].as_str().unwrap(),
            stored_config: &input["storedConfig"],
            config: &input["config"],
            touched_sections: &touched,
            base_version: int("baseVersion"),
            current_version: int("currentVersion"),
        };
        let tier = if case["tier"] == "premium" { Tier::Premium } else { Tier::Standard };
        assert_eq!(content_needs_tier(&write), case["needsTier"].as_bool().unwrap(), "{name}: needsTier");
        assert_eq!(decision_json(content_decision(&write, tier)), case["expect"], "{name}");
    }
}

/// AR-55: both writers share the exact merge/clear semantics for optional RSVP fields (`null` removes the key so
/// stored config holds no such property, omitted keys preserve stored values).
#[test]
fn clearable_rsvp_fields_and_merge_cases_match_typescript() {
    let vectors = vectors();
    let expected_fields: Vec<String> = vectors["clearableRsvpFields"]
        .as_array()
        .expect("clearableRsvpFields")
        .iter()
        .map(|value| value.as_str().unwrap().to_string())
        .collect();
    assert_eq!(rules::CLEARABLE_RSVP_FIELDS.iter().map(|field| field.to_string()).collect::<Vec<_>>(), expected_fields);

    let cases = vectors["mergeCases"].as_array().expect("mergeCases");
    assert!(cases.len() >= 6, "merge/clear vectors are covered ({} cases)", cases.len());
    for case in cases {
        let name = case["name"].as_str().unwrap_or("?");
        let actual = rules::merge_detail_config(&case["current"], &case["patch"]);
        assert_eq!(actual, case["expect"], "{name}");
    }

    let direct = json!({
        "quote": { "enabled": true, "text": "Welcome" },
        "rsvp": { "enabled": true, "deadline": null, "maxGuestsPerRsvp": null }
    });
    assert_eq!(
        rules::strip_cleared_optional_fields(&direct),
        json!({
            "quote": { "enabled": true, "text": "Welcome" },
            "rsvp": { "enabled": true }
        }),
    );

    let kept = json!({
        "rsvp": { "enabled": true, "deadline": "2026-07-01T23:59:00+07:00", "maxGuestsPerRsvp": 4 }
    });
    assert_eq!(rules::strip_cleared_optional_fields(&kept), kept);
}
