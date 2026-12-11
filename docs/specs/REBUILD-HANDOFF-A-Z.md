<!-- SUMMARY (first 7 lines — greppable) -->
# Invitesion Invitation Platform — Rebuild Handoff A–Z
> WHAT: The original product and architecture handoff for a rebuild or transfer to another codebase.
> STATUS: HISTORICAL specification. Not the current build sequence, provider configuration, list of supported categories or acceptance record.
> OWNER: Architect
> DEPS: AGENTS.md, AGENT_WORKFLOW.md, docs/PROJECT_OVERVIEW.md, docs/DATABASE_SCHEMA.md, docs/systems/
> GREP: rebuild, invitation, customer, editor, renderer, agent, guest, product requirements, handoff
> UPDATED: 2026-12-11 (B.17 English edition; original section numbers retained)

**Current authority.** Start new work with `AGENTS.md`, `docs/build/progress.md`, `docs/build/engineer-handoff-prompt.md` and `docs/build/phases.md`. Read this document as a record of the earlier proposal. Current owner decisions override it. The original default language, provider proposals, static prices, forms, revision limits and URLs below are not instructions to change production. The original handoff considered the public renderer incomplete until a browser had exercised it.

The project subsequently adopted English source, Next.js 16, Clerk with local roles, PostgreSQL jobs and a Rust domain engine. Mayar QRIS is the launch choice; other gateways are deferred. Automatic messaging is not approved. The active list has 23 occasions; internal storage forms do not define that list. The owner supplies real templates. ADR-O46 permits only explicitly offered options, not arbitrary layout changes. See the current contracts before using any historical example.

## 0. Executive summary

Invitesion lets hosts create, edit, publish and run digital invitations in Indonesia. The proposed journey was to choose the event, template, style and palette; enter facts in a form or guided chat; upload photos, QR images and media; preview and save a draft; pay once to activate it; publish a public address; import guests and share personal links; collect responses and wishes; track visits and check-in; and manage all invitations from one account. A design assistant and a revision assistant over WhatsApp were proposed, not established as live features. The original locale proposal was Indonesian by default with an English option.

| Surface | URL | Audience | Access |
|---|---|---|---|
| Marketing | `/` | Prospective customers | Public |
| Customer dashboard | `/dashboard/*` | Customers | Server-side session and resource permission |
| Admin | `/admin/<entry>/*` | Internal team | Private entry plus local admin role |
| Invitation | `/i/:invitationSlug/:guestSlug` | Guests | No customer login; guest access policy applies |

The canonical customer path is `/dashboard`, not `/customer`. A URL prefix is never proof of ownership.

## 1. Product decisions that must not change silently

### 1.1 Business model

One payment buys one invitation, not a subscription. One email identifies one customer who can own many invitations. Every new activation has its own order. The active window is 12 months. The original expiry proposal kept the page visible and read-only, closed RSVP and wishes, retained the roster and suggested an extension prompt. The current owner decisions govern expiry and renewal.

### 1.2 Payments

The early proposal named Midtrans Snap, a unique provider order ID, SHA-512 notification verification, a server-side status check and a transaction covering payment, account creation and assignment. **This provider and automatic account-creation proposal were superseded.** The durable principles remain: an authenticated server notification is not a browser redirect; verify provider state against the stored order, handle retries idempotently, and keep provider details out of the domain model. A redirect alone cannot grant access. The current contract is `docs/systems/payment.md`.

### 1.3 AI

The proposed MVP included only a Design Agent for intake and configuration assembly and a Revision Agent for changes. Sales, promotion, after-sales and analytics agents were out of scope. The assistant returns structured data or uses narrow tools, never HTML. Application code renders the configuration deterministically.

### 1.4 The customer chooses the design

The customer chooses the template, style, colors and final content. The assistant collects facts and assembles the approved selection. It must not select or replace a design, mood or palette on its own.

### 1.5 Guest URL

```text
/i/:invitationSlug/:guestSlug
/i/wedding-andi/budi-santoso
```

The early proposal used a name-derived slug with `-2`, `-3` and subsequent suffixes for collisions. Its uniqueness scope was `(invitation_id, slug)`. Guest names came from the guest table at render time, never from invitation configuration. Personal links could display a prefilled, non-editable RSVP name. Current opaque-link and passcode policies are additional controls.

### 1.6 WhatsApp

The early `WhatsAppProvider` abstraction was intended to separate messaging from the domain. Its suggested third-party gateway was rejected. The choice between a single platform sender and customer-linked senders affects the proposed `wa_devices` table. Do not implement that proposal without the owner's decision. The current model uses user-initiated links. Q-O18 governs any future official-platform integration.

## 2. Original technology choices

The proposed stack was Next.js 14 App Router, React, TypeScript, Tailwind and shadcn/ui, server-side sessions, Zod, Drizzle, PostgreSQL and pnpm. Optional proposals included Redis/BullMQ for background work, LangGraph, Midtrans and Fonnte. These are not a dependency inventory. See `AGENTS.md` for the current implementation and explicit exclusions.

Supporting libraries under consideration included Lucide, a session library, a CSV parser, media metadata and MIME validation, and a QR generator. Validate all incoming data on the server and scope each resource to its authorized user. Do not commit credentials, store runtime uploads under `public/`, or use compilation alone as proof of a working feature.

## 3. Recommended repository structure at the time

The original working tree used the earlier Vienne name. The layout below describes responsibilities, not an inventory of present routes.

```text
vienne-invitation-platform/
  app/
    (marketing)/page.tsx, pricing/page.tsx
    (auth)/sign-in/page.tsx, sign-up/page.tsx
    (customer)/dashboard/
      layout.tsx, page.tsx, invitations/page.tsx
      invitations/[id]/page.tsx, edit/page.tsx, guests/page.tsx, planner/page.tsx
      planner/page.tsx, templates/page.tsx, profile/page.tsx
    (public-invitation)/i/[invitationSlug]/[guestSlug]/page.tsx
    admin/[entry]/
    api/auth/, invitations/[id]/, guests/, media/[...path]/, payments/, webhooks/
    media/[...path]/route.ts
  components/marketing/, dashboard/, invitation-editor/, invitation-renderer/, guests/, ui/
  lib/auth/, db/schema.ts, agents/, payments/, whatsapp/, storage/, validation/
  lib/invitation/config-schema.ts, service.ts, renderer.ts, module-visibility.ts, detail-config.ts
  drizzle/
  public/fonts/, static-assets/
  storage/uploads/   (runtime, outside the public directory)
  tests/unit/, integration/, e2e/
  docs/, scripts/, .env.example, AGENTS.md, package.json, README.md
```

## 4. Environment variables

Use the maintained `.env.example`; never commit a local environment file. The old example grouped runtime mode, application URL, database connection, optional job service, session handling, private admin entry, email allowlist, provider settings and upload limits. The local upload root was `./storage/uploads` and the proposed image ceiling was 5,242,880 bytes. Provider-specific settings in the old proposal are obsolete. Supply credentials through the deployment environment, never through URLs, client bundles or documentation. Keep test-only access confined to controlled non-production environments.

## 5. Domain model and database

### 5.1 Data principles

`invitations.config` is the content source read by the deterministic renderer. The proposed revision flow creates a new `invitation_versions` row per accepted revision. Operational setup can use additive configuration sections. Live submissions, RSVP state, check-in, delivery, payments and analytics remain database facts, not configuration claims.

### 5.2 Original table sketch

The table below preserves the proposed field groups. It is not executable DDL. See `docs/DATABASE_SCHEMA.md`, `lib/db/schema.ts` and the generated migrations for current names, constraints and additions.

| Table | Original fields and relationships |
|---|---|
| `users` | ID, unique email, optional unique phone, legacy password hash, customer or admin role, creation time |
| `templates` | ID, name, category, default configuration, thumbnail, premium indicator, creation time |
| `invitations` | ID, user and template references, unique slug, event type, config, draft/published/expired state, revision count starting at zero, publication, expiry and creation times |
| `invitation_versions` | ID, invitation, version number, config, customer or agent author, live marker, timestamp |
| `media_assets` | ID, invitation, photo/video/music type, asset or path, serving reference, metadata, creation time |
| `guests` | ID, invitation, name, slug, phone, category, QR reference, sent/open timestamps and count, RSVP state, party size, check-in time |
| `guest_messages` | ID, invitation, optional guest, name, message, hidden state, creation time |
| `orders` | ID, user, optional invitation, tier, amount, pending/paid/failed state, originally a unique provider order ID, creation time |
| `payments` | ID, order, provider, transaction ID, status, raw payload, creation time |
| `conversations` | ID, customer phone, optional invitation, messaging channel, state, creation time |
| `messages` | ID, conversation, customer or agent sender, content, creation time |
| `agent_tasks` | ID, invitation, design or revision type, status, input and output JSON, optional version, creation time |
| `wa_log` | ID, invitation, optional guest, inbound/outbound direction, status, payload, creation time |
| `customer_memory` | ID, unique user, preferences, last interaction and update times |
| `customer_session_summary` | ID, user, conversation, optional invitation, summary up to 300 characters, optional next action, draft or confirmed state, creation time |
| `analytics_events` | ID, invitation, optional guest, view, response, message or check-in event, metadata, timestamp |
| `intake_session` | ID, invitation, event type, slots, template and palette, in-progress, ready or assembled state, update time |

### 5.3 Original indexes and constraints

Unique email, phone where present, invitation slug, invitation-scoped guest slug and order identity. Lookups by owner, invitation and RSVP state, invitation and analytics timestamp, and conversation or message by customer phone and invitation were expected. Later provider-neutral payment identifiers supersede the old proposed order field.

## 6. Event types and field contract

The six historical storage forms were never meant to be one form with different labels. This section preserves the original field design, not permission to create excluded categories. Use the occasion registry and profile rules for live behavior.

### 6.1 Wedding

Required in the proposal: names and parents for both partners, ceremony type, date, time, venue and address. Optional: nicknames, birth order, social profiles, multiple events, story, gallery, additional hosts, RSVP, wishes, gifts, approved quotes, countdown, livestream, dress code, clan names and health guidance. Proposed ceremony identifiers included `akad`, `resepsi`, `pemberkatan`, `ngunduh_mantu`, `lamaran`, `midodareni`, `siraman`, `panggih`, `martumpol`, `pawiwahan` and `mepandes`.

### 6.2 Aqiqah

The historical form requested the child's name, gender, birth date, parents, date, time, venue and address. Optional fields included a name meaning, host-provided words, maps, gallery, RSVP, an optional gift and family or guest names.

### 6.3 Tasyakuran

Use occasion-specific terminology. Event basics were required. Family, child or profile details depended on the actual subtype and template, not a disguised wedding form.

### 6.4 Khitanan

The proposed fields described the ceremony, child and family, without unrelated partner or love-story modules.

### 6.5 Birthday

The proposal required the celebrant's name, date, time, venue and address. Optional fields covered age, map, milestones, gallery, responses, countdown and a wishlist rather than a wedding bank section.

### 6.6 Corporate or event

The proposed minimum was an event name, date, time and location. Optional: description, maps, agenda, speakers, contact, sponsors, dress code, registration, capacity, ticket and QR check-in. Corporate events normally omitted wedding wishes, couple, gifts and background music.

### 6.7 Shared RSVP contract

The original conceptual object combined an enabled switch, optional deadline, a guest-count prompt and a message field. Labels can vary, but storage should not fork by occasion. Use `lib/invitation/detail-config.ts` for actual properties, not a translation of historical field names.

### 6.8 Faith-aware content

Never infer belief from names. The customer supplies the context. The historical proposal considered Muslim, Christian, Catholic and Hindu or Balinese contexts, with neutral or customer-selected wording for mixed gatherings. Do not invent religious material or present generated copy as fact. Current policy omits any unapproved or unavailable quotation.

## 7. Template catalog

The initial 10–20-template catalog did not justify an external search engine or embeddings. The proposal used a gallery, occasion and style chips, color swatches, optional portrait or landscape filters, and a large preview. Combine selections within a dimension with OR and dimensions with AND. Allow broadening a zero-result search. Use a bottom sheet on mobile. Styles included elegant, minimalist, rustic, floral, modern, Islamic and playful. The customer owns the choice.

```json
{
  "id": "tpl-012",
  "name": "Rustic Garden",
  "thumbnail_url": "asset-reference",
  "preview_url": "asset-reference",
  "occasion": ["wedding"],
  "style": ["rustic", "floral"],
  "color_palette": ["green", "cream"],
  "color_hex": ["#6B8E5A", "#F5F0E1"],
  "format": "portrait",
  "is_premium": false,
  "sort_order": 12
}
```

This is historical example metadata, not an active package, a price or a design approval.

## 8. Customer experience and frontend

### 8.1 Marketing landing page

The home page should explain the invitation product, show event categories, capabilities and previews, explain one-time pricing, answer common questions and provide entry points to creation, template selection and account access. The proposed menu grouped event types, features, resources, pricing, sign-in and creation. Feature groups covered sites, forms, guests, communications, check-in, analytics and integrations. Resources included guidance, templates, FAQ, help and contact. A planned card should be clearly labeled, noninteractive and marked `aria-disabled="true"` without a false destination. Current availability and exclusions take precedence.

### 8.2 Authentication

Offer registration, sign-in and the approved recovery method. Server-side sessions protect `/dashboard/*`. Authenticated customers enter `/dashboard`. Do not expose administrator routes to customers. Incorrect admin addresses return 404 rather than a generic login screen.

### 8.3 Dashboard shell

Desktop: a consistent brand, narrow sidebar, quiet utility bar, overview, invitations, approved guest operations, templates, profile and sign-out. On phones, a compact header opens a drawer below it with a backdrop and body scroll lock. Close on the close button, outside tap, Escape or route change. Keep the profile action in the mobile bar, not duplicated in the drawer. Horizontal scrolling is not a substitute for navigation.

### 8.4 Invitation list

Show the customer's invitations with event type, status, expiry and progress. Permit creation, the invitation control center, preview and permitted publication actions. Enforce ownership on the server.

### 8.5 Control center

Show completion, draft/published/expired state, preview, blockers, next action, available guest and response counts and valid module shortcuts. Do not add a tile that repeats this overview. Separate public content, RSVP settings, wishes visibility, gifts, music and gallery from guest operations, delivery, check-in and internal planning.

### 8.6 Editor

Use a simple back link in the header rather than a raw slug or record ID. Place section titles, short descriptions, labeled fields, useful example placeholders and upload constraints in the body. The original desktop width was `max-w-5xl` rather than `max-w-3xl`. Use readable, lightly bordered cards and full-width fields on mobile. Put save and preview in a separate card below the fields in normal flow, not in a fixed bar or header. A successful save shows a saved state. Use one module menu and one navigation controller for URL and local state. Test Back from a nondefault section to the control center and then to the list.

### 8.7 Type-specific modules

The following was an illustration of the original rule, not the live allowlist. Use the same policy for the sidebar, entry grid, route guard and renderer.

```ts
const HIDDEN_MODULES_BY_TYPE: Record<EventType, ModuleId[]> = {
  wedding: [],
  birthday: ['couple', 'love-story', 'gift-bank'],
  aqiqah: ['couple', 'love-story', 'gift-bank'],
  tasyakuran: ['couple', 'love-story'],
  khitanan: ['couple', 'love-story'],
  corporate: ['couple', 'love-story', 'gift-bank', 'background-music']
};
```

### 8.8 Media upload

Use a file picker for uploaded media. Check type, file content and size, process moderation and metadata where required, store outside `public/`, record a stable reference and serve authorized media through `/media/[...path]`. The proposal allowed PNG, JPEG and WebP up to 5 MB per image. Keep gallery order explicit, not inferred from filenames, URLs or database IDs. Advertise audio uploads only when the whole flow actually works.

### 8.9 Public renderer

The public invitation is a separate acceptance path. Resolve the invitation and guest, enforce publication and visibility, personalize from the guest record, and render the selected template from config. Show relevant partner, child, celebrant or organization data, served media, RSVP, visible wishes, approved gift information, maps, streaming and countdown where configured. Escape all free text. Use only approved opening or quotation content. Record views and the guest's deduplicated open count. After expiry show read-only content without writable responses or wishes. Guest links do not require a customer account.

## 9. Historical backend API proposal

The following is an inventory of proposed responsibilities, **not** a promise that these earlier URL shapes exist. Current App Router actions, the Rust contract and owner decisions determine actual endpoints. Require the current identity and appropriate ownership for each private operation. Return a normal not-found response for an inaccessible resource. Validate the event type, slug, required content, template and active period before publication. Use typed, controlled config changes.

| Group | Original operations |
|---|---|
| Account | Sign-up, sign-in, sign-out and recovery under `/api/auth/`. Superseded by Clerk. |
| Invitations | List and create under `/api/invitations`; read, update, delete, publish, unpublish, preview and edit details under `/:id`. |
| Media | Upload under the invitation, serve `/media/:path...`, remove a media item or change order. Unauthenticated 401, unauthorized 403 or 404, unsupported media 415, oversized 413, invalid path 400. Successful uploads return a stable reference. |
| Guests | Invitation-specific list, create, update, delete, import, export and communications. Personal response, wish and check-in operations require their own authorization; an old route sketch is not permission to expose a desk action publicly. |
| Intake | Read and update slots, assemble configuration, propose revisions and apply an approved draft. |
| Payment | Create an order and read its status. The proposed notification sequence verified the sender and provider status, locked the order and skipped a settled order. A valid first settlement updated the order and entitlement atomically. The original proposal also included automatic account creation. |

## 10. Design Agent specification

### 10.1 Five stages
1. The customer browses, filters and chooses a template.
2. Forms and chat collect facts into slots.
3. Validate dates, times, URLs, enumerations and required fields.
4. Optionally propose copy and wait for the customer's edits or approval.
5. Deterministic code assembles the draft.

### 10.2 Extractor versus assembler

Structured model output proposes candidates only. Each fact needs its source utterance. Proposed slot states were `filled`, `empty`, `needs_confirmation`, `pending_customer` and `ai_drafted_pending_approval`. The assembler accepts only filled facts and approved copy, validates again on the server, produces one JSON configuration and creates the draft and version transactionally.

### 10.3 Preventing invented facts

Ask for missing required values, one field at a time. Reject or confirm unsourced facts. If the customer does not yet know, retain a pending slot. Clarify which ceremony a time refers to before applying it. The server revalidates every value.

### 10.4 Narrow tools

```text
set_fact(field, value)
mark_missing(field)
request_clarification(field, question)
draft_copy(section, context)
apply_template(template_id)
apply_palette(palette_id)
assemble_config()
```

The server must verify that the requested template supports the intake occasion. These are proposed tool responsibilities, not live integrations.

### 10.5 Fallback

If the model times out or is unavailable, offer the manual form, keep saved slots and allow completion without chat.

## 11. Revision Agent via WhatsApp

Example requests concern ceremony times, an allowed color choice or replacement cover photo. Parse a narrow request, clarify ambiguous details, and require explicit approval for sensitive facts such as names, dates and times. `propose_change` creates a draft diff. Return a summary and preview. Apply only after customer confirmation. `apply_change(draft_id)` must be idempotent and create a version while preserving rollback. Charge revision quota only under an approved rule. Early tool sketches included `update_event_time`, `set_theme_color` and `replace_photo`. Current design locks and slot permissions take precedence.

The original limit was three revisions. Counting a completed chat as one revision was a recommendation, not a final decision. This section neither enables automatic messaging nor grants access to an invitation.

## 12. Guest management

- **Import:** proposed CSV or spreadsheet fields were name, phone and category. Normalize numbers, resolve slug collisions, generate the relevant QR reference and report row-level errors. Under a partial-import policy one invalid row need not discard valid rows.
- **RSVP:** the initial statuses were pending, confirmed and declined. Retain party size, allow the owner to read responses and export data, and close writes after expiry. Later contracts add further states and a separate waiting column.
- **Guestbook:** guests submit messages; the owner moderates them. Never list hidden messages publicly. The editor controls visibility, wording and moderation settings, not live submissions.
- **Analytics:** record `VIEW`, `RSVP`, `GUESTBOOK` and `CHECKIN` with an invitation, guest where known, minimal metadata and timestamp.

## 13. Event operations and planner

The planner belongs to internal operations, not the guest-facing editor. The proposal considered `/dashboard/planner` and `/dashboard/invitations/:id/planner`. It covered coordinator name and phone, private notes, preparation checklist and progress. Reuse storage contracts where appropriate but expose planning from the dashboard or overview, not a duplicate editor tile.

## 14. Original UI design system

The original proposal used light cards, dark text, an orange dashboard accent, consistent marketing colors, readable typography, limited movement and 8–12 pixel corners. Buttons were rectangular with 8–11 pixel corners. Small badges could be pills; the main action was not. Avoid a narrow form surrounded by excessive whitespace. Inputs need labels, realistic examples and clear feedback. Uploads need a picker, preview, progress and errors. Empty states should explain the situation and offer one relevant action. The save card belongs at the bottom of the body.

Ensure keyboard access, visible focus, associated labels, accessible names on icon buttons, drawer focus management and Escape, sufficient contrast, disabled semantics for unavailable actions and a non-color cue for essential information. Current styling is governed by `docs/build/design-system.md`.

## 15. Protection requirements

Use provider-managed credentials and secure session handling. Require request validation, applicable CSRF protection, rate limits, per-resource authorization and administrator restrictions. Encode rendered free text. Validate file contents, sizes, allowed formats and storage paths. Authenticate provider notifications. Make payment and revision application idempotent. Keep credentials and sensitive payloads out of source, URLs, logs, documentation and responses.

The original review checklist covered tenant separation, guest access, safe media handling, rendered text, notification integrity, duplicate operations, sign-in protections, messaging consent and upload limits.

## 16. Testing and verification

### Unit and integration

Unit coverage should include slug collisions, per-form schemas, module visibility, expiry, webhook validation, payment idempotency, sourced intake, escaping and file validation. Integration coverage should include sessions, invitation ownership, publication, upload and serving, guest import and export, RSVP read-back, moderated wishes, payment processing, proposed edits and expiry.

### Critical journeys
1. A signed-out dashboard visitor reaches authentication.
2. A customer creates a draft.
3. Choosing the design opens the appropriate forms.
4. Facts persist after save and reload.
5. Uploaded media survives reload.
6. Preview works according to its access policy, distinct from the public guest route.
7. The entitled customer publishes.
8. The guest's personal link displays the intended name.
9. The host receives the submitted RSVP.
10. The owner can moderate a guest message.
11. Another customer cannot access the invitation or its operations.
12. Duplicate notifications do not duplicate fulfillment.
13. An expired page remains visible without writable guest actions.
14. The drawer and editor work at 390 pixels.
15. Back navigation synchronizes the URL and visible section.

### Visual and form verification

Running the build or obtaining HTTP 200 is not visual proof. Use the actual service, account and target record. Inspect desktop and mobile captures in a browser. Check for stale processes, caching and browser errors. For each form record the field labels, visible modules and accessible routes. Identical controls on every occasion indicate a problem.

## 17. Commands

The original checklist named pnpm installation, development, build, lint, tests, database generation, migration and seeding, plus `git diff --check`, local route status and Node tests. Not every historical script exists today. Follow `AGENTS.md` and use only the approved environment for database changes. A build alone is never enough.

## 18. Deployment

The original deployment checklist covered migration, application release, environment verification, restarting the active process manager, readiness, a public route, an authenticated route, a guest invitation, notification handling, captured staging or production evidence and log hygiene. If a built route returns 404 in the running service, confirm the intended process is serving that port before diagnosing a route issue. Today's infrastructure and release approvals are in the production runbook.

## 19. Seed fixtures

Use isolated fictional fixtures for each of the six historical storage forms: wedding, birthday, aqiqah, tasyakuran, khitanan and corporate. Give each a stable slug, representative fictional details, at least one guest, optional sample media and draft and published variants. Include expired coverage. Screenshots and end-to-end checks must not depend on production credentials. A fixture is not a live catalog offering.

## 20. State recorded in the original handoff

The old checkout at `/root/.hermes/profiles/operator/projects/invitation-platform` was described as Next.js 14 with TypeScript, Drizzle and PostgreSQL. The editor had begun separating fields and modules by event type. `ceremonyProfile` was a shared superset with narrower UI subsets. Uploads went outside `public/` and were served under `/media/[...path]`. The editor used a simple header, a wider body and save controls below the fields, with a mobile drawer. Planning was separate. Theme editing was not a default entitlement. The proposal encouraged splitting the large editor into components and correcting CSS at its source rather than adding override files.

The public renderer and complete guest journey were the critical unverified path at that time. Consult later evidence before treating an old gap as current or a local test as production readiness.

## 21. Open items at the original handoff

1. One platform sender or customer-managed senders, with a possible device association table for the latter.
2. How to count a revision; a completed chat was only a recommendation.
3. Authentication provider if replacing the starter.
4. Pricing tiers and entitlements.
5. Local or S3-compatible storage in production.
6. Image and audio moderation policy.
7. Administrator features beyond templates, profile and security.
8. Whether custom domains belonged in the MVP or a later premium phase.

These are historical questions. Consult `docs/build/decisions.md` and the current open questions before requesting another decision.

## 22. Original definition of done

The earlier checklist required distinct public, account, administrative and guest surfaces; session and ownership checks; six genuinely different forms; customer-led catalog selection; draft creation, editing and persistence; file uploads; preview; publication, unpublication and read-only expiry; unique guest links and collision handling; RSVP, moderated wishes, import, export and analytics; verified payment and the proposed account flow; messaging abstraction and logs; sourced intake; confirmed, versioned revisions and rollback. It also required mobile evidence, negative access checks, build, lint, unit, integration and end-to-end results, live route checks, current documentation and no committed credentials. This is not a list of completed features.

## 23. Original recommended rebuild order

| Stage | Proposed deliverable |
|---|---|
| 1. Foundation | Setup, environment validation, schema, migrations, sessions, customer and administrator boundaries, fixtures |
| 2. Invitations | Form schemas, catalog, creation, editing, validation, module visibility and control center |
| 3. Editor | Per-type forms, save and reload, upload, preview and publication checks |
| 4. Guest surface | Deterministic rendering, personal links, RSVP, wishes, expiry and analytics |
| 5. Operations | Roster, import and export, QR, delivery state, check-in and summaries |
| 6. Commerce | Pricing, provider notifications, idempotency and activation |
| 7. Assistance | Intake, extraction, assembly, approved communications, confirmed changes, versions and rollback |
| 8. Release preparation | Access checks, mobile and visual evidence, speed, observability, deployment verification and documentation |

Every stage should produce something runnable and verifiable rather than isolated stubs. This old eight-stage outline is superseded by the single A–F sequence in the build guide.

## 24. Agent handoff rules

Read the relevant documents and routing rules. Plan by phase. Do not invent missing requirements. Record decisions before implementing them. Run the application and tests. Verify changed interfaces in a browser. Update documentation with implementation changes. Report evidence, relevant routes and known gaps, including features not live. An endpoint, schema or successful build alone is insufficient: a customer must be able to reach the action, use it, reload the result and, where appropriate, see the guest-facing outcome.

## 25. Source documents

The original sources were `AGENTS.md`, `AGENT_WORKFLOW.md`, `docs/PROJECT_OVERVIEW.md`, `docs/DATABASE_SCHEMA.md`, the design, AI, template, guest, payment, messaging and customer memory references under `docs/systems/`, and `docs/design-research/`. Escalate unresolved conflicts to the architect or owner instead of silently overriding a later decision.

**End of historical rebuild handoff.**
