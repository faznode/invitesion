<!-- SUMMARY (first 7 lines — greppable) -->
# design-agent.md — Intake and deterministic assembly
> WHAT: Five intake stages, separation of extraction and assembly, evidence for facts, typed fields per occasion and approval rules.
> STATUS: MVP specification, not an enabled assistant or a live catalog. The current occasion registry, detail schema, design lock and publication checks prevail.
> OWNER: Operator
> DEPS: ai-agents.md, DATABASE_SCHEMA.md (invitations.config, invitation_versions, agent_tasks), PROJECT_OVERVIEW.md, template-catalog.md
> GREP: design agent, intake, assembler, slot filling, extractor, config, schema, template, copywriting, guardrail, enum, state, asset bank
> UPDATED: 2026-12-11 (English source, ADR-O22, ADR-O31 and ADR-O46); original review 2026-07-15

## Core rule
The customer chooses the template, style, palette and any supported alternatives. The assistant gathers information and assembles what the customer selected. It does not recommend or replace designs on its own initiative. The owner supplies the real invitation designs. Current templates are mocks.

Distinguish facts from prose (B2). Names, dates, times, venues, payment details and family names must come from the customer. Ask for missing information. If uncertain whether an item is a fact, treat it as a fact. Opening remarks, an introduction or a story may be drafted in plain text on request, but the customer must approve or edit them before use. Never generate markup or invent a religious quotation. The approved corpus rule overrides any earlier proposal for generating quotes.

## Five stages
1. **Selection.** The customer filters the gallery by occasion, style and color, then chooses a template. Resolve its active occasion and permitted storage form on the server before intake. Bind `intake_session.event_type` to that selection. The original design derived it directly from `template.occasion`; use the current registry and profile rules instead. The selection determines which fields may be filled.
2. **Intake.** Use a guided form for facts and optional conversation for unanswered questions. Never silently complete a field from model output.
3. **Validation.** Check real dates, local times, time zones, URLs and allowed options. Ask for clarification rather than guessing.
4. **Optional copy.** Draft requested prose for customer review. The customer can skip this step and write everything manually.
5. **Assembly.** Deterministic code combines verified values and explicit design selections into a validated JSON draft. The customer reviews the preview before publication.

## Extraction is not assembly
The extractor proposes structured candidates from the customer's own words. Under strict output rules each candidate has a field, value, status and, for facts, a source utterance. The server independently enforces an allowlist and validates type, format and range. The extractor has no authority to publish or assign prices.

| State | Meaning | Next step |
|---|---|---|
| `empty` | No source value | Ask for the fact if required |
| `needs_confirmation` | Ambiguous or unsupported candidate | Confirm the intended meaning and source |
| `pending_customer` | Customer cannot answer yet | Save progress and allow a later return |
| `ai_drafted_pending_approval` | Unapproved draft prose, never a fact | Wait for explicit approval or an edit |
| `filled` | Supported fact or explicitly approved text | Eligible for deterministic validation and assembly |

The three safeguards are independent: only filled fields enter the result, each factual value requires a source and the server validates the result again. Copy follows its own approval path, not the fact-extraction shortcut. The assembler refuses pending generated text. It checks the selected template and palette and produces only fields accepted by the current invitation schema.

## Intake loop and persistence (B1, S1, S5)
Choose the highest-priority missing required field. Ask one natural question about one thing, then process the answer. For “10:00”, clarify which event if there are several. Ask at most twice about an ambiguous field. If the customer does not know yet, mark it pending, offer to resume later and move on. Do not repeatedly demand the answer. Optional pending fields do not block assembly. An incomplete intake can be saved as unfinished progress; that is not a publishable invitation.

The proposed `intake_session` record carries `id`, `invitation_id`, `event_type`, `template_id`, `palette_id`, `updated_at`, `status` (`in_progress`, `ready`, `assembled`) and a JSONB map of fields to value, status and source. Persist each confirmed update or missing marker. Resume from stored state, not model memory. A timeout or service error must leave a working manual form and keep all prior progress. Only a completed required set becomes an assembled draft. This historical specification does not change the wizard's existing optional-date policy.

## Versions and rollback (B2, B3)
The proposed assembler emits one JSONB configuration with sections, not a separate database table per section. Insert a draft version, initially not live. The early proposal allowed one outstanding draft per invitation, superseding an older unpublished draft. Customer approval and current publication rules are mandatory before activation. Retain earlier approved versions for rollback. A revision proposes a new version rather than changing a live one in place. One completed conversation per revision is a proposal under OPEN ITEM #3, not an approved quota rule.

If validation or persistence fails, roll back the entire assembly transaction. Preserve intake progress and tell the customer which field needs correction. Version restoration must retain the current design and observe the same entitlements as ordinary writes. See `ai-agents.md` and `payment.md`.

## Field inventory from the original research
The July 2026 review compared search descriptions, not complete provider pages. Named sources included ciptagrafika, seremoni.id, sannubari, acaranya.id, indoinvite, undangandigital.io and mendjamoe. These are field ideas, not permission to copy designs or evidence that a feature is live. Use flexible ordered event and section lists.

**Global.** `guest_name` is never part of shared configuration. Resolve it from the guest record at render time. Opening and closing words come from the customer. Other optional choices include a permitted music link with a playback control, WhatsApp sharing and a custom slug. A custom domain was a premium proposal. An opening quotation appears once and only if approved.

**Wedding.** Collect both partners' full names, optional short names, parents, birth order, photos and social links. A cover may show short names, the main date and a customer photo. Each event has its own kind, date, start and optional end time, location, address and map. Optional sections include a dated relationship timeline, captioned gallery, extended family or other hosts, wishes, RSVP, guestbook, bank or wallet details, host QRIS, countdown, stream, dress code, health guidance and biographies. Family or clan names are important in the Batak context. Do not impose the customs of one occasion on another.

**Historical family ceremony forms.** These describe stored forms, not new discoverable categories. The early inventory included a child's name, sex, birth date, name meaning, parents, opening words, the family's own prayer, date, time, place, address, map and optional gallery, RSVP, gifts and extended hosts. Follow the active registry and child-photo rules. Do not create new invitations for excluded categories.

**Birthday.** Name, optional age, greeting, date, time, venue, address, map, optional annual photo milestones, gallery, RSVP, countdown and wishlist. Design style belongs to the template choice, not a required customer fact.

**Organization and community events.** Event name, description, dates and times, location, map, agenda with time and session description, speakers with roles and optional photos, registration or RSVP, attendance limits, contact person, optional sponsor marks and dress code. Personal guest names and QR tickets belong to the appropriate guest, not the shared document. Background music is normally omitted.

The original proposal used a single reply concept across event labels: enabled state, deadline, party size and wishes. Current RSVP, guestbook and registration structures are defined in `lib/invitation/detail-config.ts`; the wording of a screen does not change what a field stores.

### Ceremony and cultural variation
Support a flexible sequence instead of hard-coding valid pairings. The original ceremony inventory included `akad`, `resepsi`, `pemberkatan`, `ngunduh_mantu`, `lamaran`, `midodareni`, `siraman`, `panggih`, `martumpol`, `pawiwahan` and `mepandes`. Validate individual choices and required details, not the customer's combination.

- A Muslim ceremony and reception may include a customer-supplied dowry detail. Christian and Catholic services may need a church name and service time. Religious wording must follow the approved source policy.
- Batak celebrations can span several ceremonies and a reception, with clan names. Javanese and Sundanese sequences may include family rituals, regional titles or scripts. Balinese celebrations may use regional dates and distinct ceremonies. Do not infer a customer's tradition or automatically insert text.

## Proposed strict field names (S2)
These are English equivalents of the initial intake vocabulary, not new database columns or a replacement for the current schema. Reject a field outside the resolved allowlist. Dates are ISO calendar dates, times use `HH:MM`, social, map and stream links must be valid URLs and lists contain validated objects.

| Profile | Original required intake fields | Optional fields |
|---|---|---|
| Wedding | Both full names and parents, event kind, date, time, venue and address | Short names, birth order, social links, map, story, gallery, hosts, bank or wallet, QRIS, approved quote, countdown, stream, dress code, health information, clan |
| Child ceremony | Name, sex, birth date, both parents, date, time, venue and address | Name meaning, host message, map, gallery, gift |
| Birthday | Celebrant name, date, time, venue and address | Age, map, timeline, gallery, wishlist, countdown |
| Corporate | Event name, date, time and location | Description, map, agenda, speakers, contact, sponsors, dress code |
| Global | None in the original intake matrix | Opening, closing, music |

## Example of a partial wedding draft
This illustrates the current field paths with fictional names. The server, not this sample, selects the form and authorized design. No approved text, gift details, personal guest data or imaginary uploaded assets are supplied.

```json
{
  "couple": {
    "groom": { "fullName": "Alex Example", "nickName": "Alex", "order": 1, "parents": "The Example family" },
    "bride": { "fullName": "Sam Sample", "nickName": "Sam", "order": 2, "parents": "The Sample family" }
  },
  "events": [
    { "id": "ceremony", "title": "Ceremony", "startAt": "2027-08-17T08:00:00+07:00", "endAt": "2027-08-17T10:00:00+07:00", "venueName": "Example Hall", "address": "1 Example Street" },
    { "id": "reception", "title": "Reception", "startAt": "2027-08-17T11:00:00+07:00", "endAt": "2027-08-17T14:00:00+07:00", "venueName": "Sample Hall", "address": "2 Example Street" }
  ],
  "rsvp": { "enabled": true },
  "guestbook": { "enabled": true },
  "settings": { "countdown": true }
}
```

Encode all free text at render time, including names, story text and closing copy. A field allowlist does not make its value trusted. Only approved assets from the permitted upload or package pipeline can be referenced. Verify content type, size, ownership, license and moderation as applicable. An asset ID in a draft is not a paid entitlement.

## Proposed operations and limits
- `set_fact(field, value)` requires a customer source and an active field. `mark_missing(field)` records an omission. `request_clarification(field, question)` resolves ambiguity.
- `draft_copy(section, context)` proposes opening, quote introduction or story text for approval. No fabricated facts or scripture.
- `apply_template(template_id)` requires an explicit selection and a server check against the session's active occasion. `apply_palette(palette_id)` is limited to options the selected design permits. ADR-O46 allows only declared bank options, with free trials in drafts and separate purchase approval for discounted premium assets. See `template-catalog.md`.
- `assemble_config()` validates and creates a draft, never a publication. Recheck types, ranges, ownership and supported fields on the server for each operation.

The architectural defaults were guided facts plus optional chat, and optional customer-approved copy. Original art generation, unsolicited creative recommendations and separate sales, promotion, follow-up and analytics assistants are outside the MVP.
