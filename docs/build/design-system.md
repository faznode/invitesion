<!-- SUMMARY (first 7 lines — greppable) -->
# design-system.md — the platform's design system, as built, and the patterns an engineer builds against
> WHAT: The canonical reference for Invitesion's tokens, type, spacing, components and wordmark as they exist in code; the reusable pattern for each surface (catalog and category pages, editor, checkout, customer and administrator dashboards, the published invitation); the state catalogue (loading, empty, validation, error, success, expired) tied to the backend answer that causes each state; what exists, what the engineer builds, and where the owner's final visual design and templates plug in.
> STATUS: Session 79, 2026-12-16: see §13 for DS-02, DS-03 and DS-07 coverage across Waves 1–4 (`317cab6`, `811c0b8`, `1eb38b3`). Session 77, 2026-12-12: see §13 for DS-01–13, Manage Center target measurements, venue alias handling and unresolved decisions. Baseline: v1.3, 2026-12-06 (Session 13 review, `D-101`; builds on thirteenth-session RSVPify-led findings `CW-26`–`CW-33`, `AR-43`–`AR-44` and adds Joy 4-track REA 6.8.0 deep findings `CW-34`–`CW-36` plus newly verified code defects `AR-45`–`AR-48` across §§8–9, §11, and §13). Sections 2 to 6 are read from the tree (`app/globals.css`, `app/layout.tsx`, `components/`); sections 7 to 10 are contracts for the engineering pass. Nothing here is a visual approval: the owner designs the final look and the final templates separately (ADR-O16, ADR-O23). Screens named "observed" were opened in the local preview in fixture mode.
> OWNER: The product owner for every visual choice; the Architect role maintains this file
> DEPS: contracts.md, phases.md, decisions.md, category-crosswalk.md, reference/08-template-system-and-harness.md, ../../app/globals.css, ../../components/brand/wordmark.tsx, ../../tools/template-harness/policy.ts
> GREP: design system, tokens, typography, wordmark, janur, ink, paper, components, states, loading, empty, validation, error, expired, gated, capacity, waitlist, deliveryMode, agenda, speakers, reduced motion, accessibility, navigation, responsive, DS-

## 1. How to use this file
- **It describes, it does not design.** Colours, type and the wordmark are the owner's. An engineer reuses what is listed in §2 to §6 and builds the behaviour of §7 to §9. A new colour, font, illustration or layout idea is an owner decision, not an engineering step.
- **Three labels.** EXISTS: in the tree today. BUILD: the engineering pass adds it, in the step named. OWNER: the owner's separate design work plugs in here.
- **One rule above the rest:** a screen never invents a state. Every state in §9 is caused by a named backend answer in `contracts.md`; if a screen needs a state that has no backend answer, the contract is extended first.
- **The mocks.** Today's 64 catalog templates, the four design families, the showcase pieces of the five group pages and every sample invitation are mocks (ADR-O23; inventory in `contracts.md` §10). They prove the contracts; they are not the final design.

## 2. Colour tokens (EXISTS: `app/globals.css`, `:root` and `@theme inline`)
The system is light only (`color-scheme: light`). A `dark` variant is declared for utilities, but no dark token set exists; do not build dark screens until the owner supplies one (DS-06).

| Token | Value | Role |
|---|---|---|
| `--paper` | `#ffffff` | the ground of every surface; `background`, `card`, `popover` map to it |
| `--ink` | `#17161b` | text, the primary action, the focus ring; `foreground`, `primary`, `ring` |
| `--ink-2` | `#4a4751` | secondary text; `muted-foreground` |
| `--mist`, `--mist-2` | `#f3f2ef`, `#e8e6e1` | quiet fills; `secondary`, `muted` |
| `--line` | `#e4e2dc` | borders and inputs; `border`, `input` |
| `--janur` | `#f0b91f` | **the one accent**: the wordmark's full stop, text selection, sparks. Named after the young coconut leaf that arches over an Indonesian celebration |
| `--janur-ink` | `#6f5300` | accent-coloured text that must pass contrast on paper |
| `--blush`, `--butter`, `--mint`, `--sky`, `--peach` | `#f8d3dc`, `#fde39a`, `#c9ead4`, `#cadff5`, `#fdd3b8` | one tint family at the same lightness, for washes behind ink text. `accent` maps to `--butter` |
| `--yes`, `--maybe`, `--no` | `#1d6b45`, `#835c00`, `#a5281b` | reply states. **Always paired with a word, never colour alone** |
| `--destructive` | `#b42318` | destructive actions and error text |

Rules:
1. **Use the semantic names** (`bg-background`, `text-foreground`, `bg-primary`, `text-muted-foreground`, `border-border`, `bg-paper`, `text-ink`, `bg-janur`, `text-yes`). A raw hex or a Tailwind palette colour (`bg-white`, `text-slate-700`) in new code is a defect.
2. **`brand-*` is a compatibility scale**, used across the workspace: `brand-50` to `brand-400` are the janur tints (`#fff9e6` to `#f0b91f`), `brand-500` is `#a87600`, `brand-600` and above are the ink. So `bg-brand-600` is the ink pill and `bg-brand-50` is a butter wash. New code uses the semantic names.
3. **`orange-*` is a deprecated alias** of `brand-*`. Never use it in new code; remove a use when you touch the line.
4. **Known debt (DS-02):** some workspace screens still carry raw palette classes (for example `bg-rose-700 text-white` in the check-in scanner and `bg-slate-100 text-slate-700` on the team page). Replace them with `--no`, `--mist` and `--ink-2` when the screen is touched; do not add more.
5. **A guest page takes its colours from its palette tokens (`tone.*`), not from this table.** The platform palette styles the product; a template's palette styles an invitation (`reference/08-template-system-and-harness.md`).

## 3. Typography (EXISTS: `app/layout.tsx`, `next/font/google`)
Two voices: the platform speaks in one face, an issued invitation in its template's faces.

| Family | CSS variable → utility | Use | Loading |
|---|---|---|---|
| Plus Jakarta Sans | `--font-jakarta` → `--font-display`, `font-display` | **everything the platform says.** The `body` rule sets it, so the public site, the workspace, the console and the sign-in screens inherit it | `display: swap`; preloaded on every route, because every route draws it, an invitation's page included (measured in the fortieth session, D-129; the thirty-ninth session had stopped the preload on the plan's word that a guest page never draws it) |
| Cormorant Garamond | `--font-cormorant` → `--font-note`, `font-note` | handwritten-feeling notes and invitation cards on the public site, in italic | `preload: false` |
| Manrope | `--font-sans` → `font-sans` | the heading face of an invitation whose host chose the `sans` pairing, and two readouts of the dashboard. **Not the text face of an issued invitation today:** the rule for `[data-invitation-renderer]` matches no element, so an invitation's text is drawn in Plus Jakarta Sans (AR-75; the owner's at the design reset). The wordmark is an image | `preload: false` since the fortieth session (D-129): a page fetches it when it draws it |
| Instrument Serif | `--font-serif` → `font-serif` | the heading face of an issued invitation; the `sans` font pairing swaps it for Manrope without another file | `preload: false` |

Rules: no fifth family without the owner; a platform screen does not set a face, it inherits the body's; a guest page uses two families only (`font-serif`, `font-sans`: the family contract); body text is at least 14 px with a line height of 1.4 to 1.6; small print of 12 px exists on guest pages and the reading mode lifts it (12 → 15 px, 14 → 17 px); host-typed names carry `dir="auto"` or `<bdi>` and `[overflow-wrap:anywhere]`.

## 4. Spacing, radius, motion, breakpoints (EXISTS)
- **Spacing:** Tailwind 4's default scale; no custom spacing token exists. Prefer `gap-*` over margins between siblings.
- **Radius:** `--radius: 0.875rem`; `rounded-sm` is 4 px less, `rounded-md` 2 px less, `rounded-lg` the base, `rounded-xl` 4 px more.
- **Easing:** `--ease-out-soft: cubic-bezier(0.2, 0.7, 0.1, 1)` for entrances, `--ease-spring: cubic-bezier(0.34, 1.4, 0.64, 1)` for small confirmations.
- **Motion that exists:** `.inv-rise` (0.6 s, once on load) on a guest page's ornament, date and guest block; never on the names or on a control; switched off by `prefers-reduced-motion: reduce` and by the reading mode. The public site has a reveal observer and smooth scrolling (`components/site/`).
- **Breakpoints in use** (counted in `app/` and `components/`): `sm:` 294 uses, `lg:` 111, `md:` 16, `xl:` 8, `2xl:` none. So the system is three widths: phone (base), `sm` (640 px and up), `lg` (1024 px and up). Build mobile first and add `sm:` then `lg:`; reach for `md:` or `xl:` only where a layout really needs it.
- **Review widths** (the harness's): 360 × 800, 390 × 844, 412 × 915, 1280 × 800, and 390 × 844 with reduced motion. Horizontal overflow is 0 px at every one (`html, body { overflow-x: clip }` is a safety net, not a licence).

## 5. The wordmark (EXISTS: `components/brand/wordmark.tsx`; OWNER's approved asset)
Live text, not an image: `invitesion` followed by a full stop, set in Manrope ExtraBold (800). The letters are `--ink`; the full stop is `--janur`. One definition, used everywhere.

| Look | Where | Tracking | Sizes |
|---|---|---|---|
| `app` (default) | signed-in and sign-in surfaces | −0.08em | `sm` 22 px, `md` 29 px |
| `site` | the public site | −0.03em, ink pinned so a section cannot recolour it | `sm` 20 px, `md` 24 px, `display` `clamp(3.5rem, 17vw, 13.5rem)` (footer) |

Rules: never redraw, recolour, re-space or re-case it; never place it over a photo; link it to `/` on the public site and to `/dashboard` in the workspace (observed); pass `href={null}` to render it as plain text.

## 6. Components that exist
| Folder | What it holds | Notes |
|---|---|---|
| `components/ui/` | `button` (variants `default`, `destructive`, `outline`, `secondary`, `ghost`, `link`; sizes `default` 36 px, `sm` 32 px, `lg` 40 px, `icon` 36 px), `card` | shadcn, style `new-york`, base `zinc`, icons `lucide`. Add further primitives with the shadcn CLI; do not hand-write a dialog, select or toast |
| `components/brand/` | the wordmark | §5 |
| `components/site/` | `site-shell`, `site-header`, `promo-banner`, `site-footer`, `page-hero`, `invite-card`, `occasion-icon`, `marks`, `pricing`, `registry`, `reveal-observer`, `smooth-scroll`, with CSS modules | the public site's shell and pieces. `announcements` is the announcement strip, the header's first row, and the pop-up, a modal in the middle of the screen over a dimmed page (ADR-O40 and D-127: the browser's modal dialog, 440 px wide, 22 px corners, the tone's tab on its top edge, the same on every width; before them a corner card, ADR-O38 and D-126; the strip came with D-124). The same file holds the dashboard's strip, the first row of the dashboard's page area, which always carries a close button. The tone an admin chose sets the strip's ground: ink for information and a new design, the janur field for an offer, a red field for an urgent notice. As the strip was described under D-124: ink ground, paper text, 14 px display type, the link underlined in janur, a 36 px dismiss button; 44 px high on one line. It renders only while `lib/announcements/rules.ts` lists an open promotion, and the list ships empty |
| `components/auth/` | `auth-shell`, `auth-provider`, `preview-access-panel`, `sign-out-button` | sign-in surfaces; the preview's role chooser |
| `components/dashboard/` | `guest-filters`, `guest-import`, `guest-whatsapp-action`, `host-insights`, `registration-panel`, `roster-banners`, `shared-invitations` | the host workspace's shared pieces; most workspace screens are composed in their route files |
| `components/admin/` | `console-filter-bar` | the administrator console |
| `components/invitation/` | `public-renderer`, `families/` (four layouts), `family-sections`, `guest-blocks` (`Notice`, `SwitchedOffNotices`, `ReadOnlyNotice`, `EventFacts`, `MapLink`, `MapBlock`, `CalendarLinks`, `ProgrammeBody`, `CeremonyProfileBody`, `VariantImage`, `PortraitsBody`, `ShareBody` and more), `guest-view.ts`, `countdown`, `cover-audio`, `gallery`, `gallery-lightbox`, `invite-share`, `map-facade`, `passcode-gate`, `post-event-memory`, `reading-toggle`, `icons` | the guest page. **The shared blocks are the contract**; a layout composes them and never builds its own guest form |
| `components/worlds/` (47 files), `components/three/` (12 files), `components/ambient/` | the showcase pieces of the five group pages and the 3D pieces | mocks (ADR-O23): the owner replaces them; nothing in the backend depends on them |

**Touch targets:** at least 44 px on anything a guest presses (`min-h-11`; the family contract). The default button is 36 px: on a guest page and on phone-first host actions use `size="lg"` with `min-h-11` (DS-03).

## 7. Navigation conventions (observed in the preview, 2026-12-05)
| Surface | Convention |
|---|---|
| Public site | header: wordmark → `/`, Templates, Pricing, Help, Sign in, and one primary action "Start free" → `/sign-up`; a "Skip to content" link comes first. Footer: the five groups, product links, account links, the contact address |
| Catalog | `/templates` lists every active design with group counts; five group pages (`/weddings`, `/birthdays`, `/family`, `/business`, `/community`); a template page `/templates/<slug>` shows a live sample and one action, "Use this theme". Filters are shareable addresses (`lib/catalog/discovery.ts`) |
| Host workspace | side navigation (`customer-shell.tsx`): Overview `/dashboard`, My invitations `/dashboard/invitations`, Guests & RSVP `/dashboard/guests` (chooser/redirect into per-invitation `/guests` in B.15), Choose a theme `/dashboard/templates`, conditional Receipts (`RECEIPTS`) and Workspace (`WORKSPACES`), Profile & account `/dashboard/profile`. Per invitation: a four-step path on the overview (Details → Guests → Preview → Publish) and a control centre (`…/manage`) linking only active launch modules (B.15) |
| Administrator console | lives under private `ADMIN_ENTRY_PATH` (`admin-shell.tsx`): Overview, Invitations, Customers, Orders, Coupons, Themes, Activity, Security, Account (`/general`; `/profile` already redirects to `/general`); a filter bar on lists |
| Guest page | no global navigation and no product chrome: cover, then sections in the family's order; the invitation's own language |

Rules for new screens: one primary action per screen; the back path is always a visible link, never only the browser's; an address is shareable when the screen has filters; a destructive action sits apart from the primary one and asks once.

**Language (DS-01, BUILD with the owner's copy):** the public site follows the EN / ID switch. The workspace mixes languages on one screen today (observed: "My Invitations" beside "Start editing invitation" and "Guests, RSVP & Check-in"). The rule to build toward: one language per screen, chosen by the viewer's locale; every new string exists in both.

## 8. Surface patterns
Each pattern names its backend contract. Statuses and field names come from `contracts.md`; where a status is not verified there, the pattern says "the refusal" and the engineer reads the code before wiring it.

### 8.1 Catalog and category pages
| | |
|---|---|
| Contract | the active category list (`contracts.md` §9; today `lib/catalog/discovery.ts`, after step B.1 the occasion registry). An excluded category has no card, no filter, no page (ADR-O22) |
| EXISTS | `/templates`, five group pages, `/templates/<slug>`, group counts, shareable filters |
| BUILD | B.12 (built 2026-12-07): an excluded template's page and an excluded event-type page answer the not-found state, and the workspace's theme list offers active themes only. B.5: sitemap and `robots.txt` from the same list. E.7: a create control on `/pricing` and on catalog cards that reaches the wizard before sign-in (FX-01 shows `/pricing` has none and `/create/<slug>` is off in the preview) |
| States | **empty:** a filter with no design shows the filter that was applied and one action that clears it, never a blank grid. **not found:** an unknown or excluded slug. **loading:** none; these pages are rendered on the server |
| OWNER | the card, the group pages' showcase pieces, the sample content of a template page |

### 8.2 Invitation editor and creation

**Dynamic configuration, session 71 (ADR-O49).** Keep public references such as `INV-JVFlower-01` at normal control size, not display type. Show them beside choices and in review, not on invitation artwork. Never show private IDs or media diagnostics as a fallback. Only decorative layers may move. Configured frames scale with the section; text, names and controls stay still. Pause and the initial reduced-motion setting suppress both the track and transforms. See the [studio proof](../worklog/2026-12-12-session-71-theme-adapter.md) for viewports and the scope of the browser checks.

**Development study, session 70.** `/theme-studio` uses the existing wordmark, paper, ink, mist and yellow action tokens. It shows a single template's asset layers next to a portrait preview, stacked on narrower screens. Accordion headings expand native radio groups. A premium choice adds the visible sample price and a decorative, pointer-transparent mark. The mark is absent when only included choices remain. Motion respects the initial reduced-motion preference and can be paused; enlarging the preview makes the other controls inert until exit. A reopened file locks the asset fieldsets while permitting text edits. Review is a modal dialog. No host layout, purchase control or published guest page changes.
| | |
|---|---|
| Contract | creation: one draft per creation key through `createDraftInvitation` (`contracts.md` §9). Saving: `PATCH /api/invitations/[id]/detail`, version-checked. The design lock: content is editable, design is not (`contracts.md` §5, §10) |
| EXISTS | the section list (observed: celebrant, event details, quote, theme and cover, gallery, music, streaming, RSVP), autosave with versions, the owner's preview `/preview/<id>`, the theme tab |
| BUILD | B.11: the refusal for an excluded category at creation. B.6 (done, tree `1a7662a`): the design-lock refusal from the shared write path, the same `422 DESIGN_LOCKED` with the paths. B.3: the theme tab offers active themes plus the invitation's own. B.14: canonical signed-in first-run path, empty-state CTA on `/dashboard/invitations`, and derived `Detail` readiness on `/dashboard`. B.15: replace raw ISO text boxes (`"RSVP deadline (ISO)"` in `editor.tsx` line 280 AND `"Start time (ISO)"` in `editor.tsx` line 276) with offset-aware `datetime-local` pickers, replace free-text `streaming.platform` `<Input>` (`editor.tsx` line 284) with a strict enum `<Select>` (`AR-47`), strip conflicting stored-only deadline fields in `module-config-panel.tsx`, fix `AR-43` (`eventOperations.contactEmail` strict-schema 400 in `module-config-panel.tsx` line 55), retire broken `secondary-events` (`AR-45`), and break the circular Check-in opt-in loop (`AR-46`). B.16: read-only live WhatsApp/Social & Google link-preview card inside Theme & Cover / WhatsApp tab powered by live config and `/i/[slug]/og.png` (keeping locked template design untouched). E.3: expose profile-specific forms including missing `corporateProfile.agenda[]` & `speakers[]` editors (`AR-44`, `CW-30`), decouple `postEvent` / `/memories` from `HIDDEN_MODULES_BY_TYPE.corporate`'s hidden `greetings` tab (`AR-48`, `CW-35`), and add optional `events[].deliveryMode` (`in_person \| virtual \| hybrid`, reusing `streaming.url`, `CW-26`). E.7: optional `"Skip for now"` on date/venue in `/create/[slug]` (relaxing `trialSaveIssues` in `lib/invitation/trial.ts` line 212) **ADR-O37 (built 2026-12-10, tree `71ca218`): the theme tab offers the themes of the invitation's own occasion, the theme in use first, and under them one sentence with a link to the theme list for every other occasion; an occasion with one theme shows that theme and the sentence** |
| States | **validation:** a field-level message beside the field, from the issue's path; the form keeps what was typed. **stale save (`409` with the current version):** say that a newer version exists, offer "load the latest" and "keep editing a copy"; never overwrite silently. **design locked (`422 DESIGN_LOCKED`):** the control that tried it is not offered at all; if it happens anyway, say the design of this template is fixed and nothing was changed. **an event ends before it starts (`422 INVALID_SCHEDULE` with the paths of the ends; AR-68, 2026-12-10):** the note under that event's end time already says so before the save (`role="alert"`, `text-rose-700`); the save status line says an event has to end after it starts; nothing is saved and the edits stay. **theme not in the paid tier (`403 THEME_NOT_ENTITLED`):** show what the tier includes and the path to checkout. **category excluded (the creation refusal of B.11):** the not-found state, with a link to the catalog; no draft exists. **success:** a quiet "saved" with the time, in a live region; no modal |
| OWNER | the editor's visual design; which content fields a final template exposes is declared in its manifest (`contracts.md` §10), not drawn by hand |

### 8.3 Checkout
| | |
|---|---|
| Contract | the server computes the price; one order per checkout key; a return from the hosted payment page marks nothing paid; settlement only after server-side verification (`contracts.md` §7) |
| EXISTS | `/dashboard/invitations/<id>/checkout` ("Activate invitation", an order summary, "Continue to payment"), manual QRIS confirmation by the administrator |
| BUILD | Phase D (M3): the hosted Mayar page and the return screen. B.8 (built, twentieth session; ADR-O26): the currency follows the country of the visitor's IP address, IDR over QRIS in Indonesia and USD elsewhere, and `FLAG_CARD_RAIL` keeps the card rail closed |
| States | **the acquirer's own payment page (Phase D, M2; only with `QRIS_ACQUIRER=mayar`; not yet seen in a browser):** a waiting QRIS order shows, in place of the code, a panel "Pay with QRIS" with the line "The QRIS code is on Mayar’s secure payment page, with the amount already set.", the primary button "Open the payment page", "This page updates once the payment is confirmed." and the same "I’ve paid, check status" link as the code panel. **The payment page is not known yet:** "The payment page is still being prepared. Nothing was charged. Try again in a minute." with the primary button "Try again", which submits under the order's own key. Both reuse the code panel's card and the primary button; nothing new is designed. **card payment not open (B.8):** a visitor outside Indonesia sees the price in USD, the summary line "Card payment opens later", and in place of the payment form the page's amber notice "Card payment for customers outside Indonesia is not open yet." with "Nothing was charged, and your draft is saved."; the progress panel says the same, and no order is written. The notice reuses the amber notice the page already had for a QRIS rail that is not open. **pending:** the order's amount, its deadline and "we are waiting for the payment"; a way to reopen the payment; never "paid" from a return. **paid:** the invitation is live, with its link, its last active day (`expires_at`) and the receipt once the runner has issued it. **expired order:** say the payment window closed and offer a new order; the coupon is free again (M5). **held:** a payment by another method: "we received a payment we need to check"; the administrator sees it (M4). **error:** the provider did not answer: keep the order, offer to try again |
| OWNER | the visual design of the summary and the result screens |

### 8.4 Customer dashboard
| | |
|---|---|
| Contract | every route checks the signed-in user and the invitation's access (`contracts.md` §4); guest facts come from one record per guest (`contracts.md` §8) |
| EXISTS | overview with the four-step path, the invitation list with publish and unpublish, the control centre, roster with reply filters and counts (observed: all, attending, maybe, not attending, waiting), insights with follow-up lists (not opened, not answered), check-in, team, cards, wishes |
| BUILD | B.14 (**DONE in the seventeenth session, tree `34cff07`; both states seen served**): the empty state of `/dashboard/invitations` is the sentence "No invitations yet." above one primary link, "Choose a theme", to `/dashboard/templates`, the words of the dashboard's first-run link; step 1 of the readiness strip on `/dashboard` shows done (check mark, and "(done)" for a screen reader) exactly when the invitation has no publish blocker (`lib/invitation/readiness.ts`), and the preview step is never shown done, because nothing stored says a host looked at it. As it was specified: canonical signed-in first-run empty-state CTA on `/dashboard/invitations` and derived `Detail` readiness step on `/dashboard` (`dashboard/page.tsx` line 60, aligned with RSVPify `/guide` & Joy `Get started 0/7` readiness checklists `CW-27`, `CW-34`). B.15 (**part 2 DONE on tree `fde2d9c`**, eighteenth session, second turn: the control centre's header carries a state pill, `Draft` (amber), `Live` (emerald) or `Expired` (slate), in the three pill colours the page already used, beside `Edit`, `Preview` and, for a draft, `Checkout`; its cards stand under four group headings set in the page's own eyebrow style, and the labels `Foundation` and `Integration required` are gone with the cards that carried them; no token and no component is new. **Part 1 DONE on tree `6cc8e7b`**, eighteenth session: the Manage Center's inline panels share the editor's conflict state; a save prepared from an older version writes nothing and says, in `role="alert"`, "This invitation changed in another tab or on another device. Reload the page and save again."; the Settings panel's fields are the list in `lib/invitation/manage-panel.ts`; the streaming platform is a select; the owner's check-in switch is the same panel on the scanner's page. Parts 2 and 3 are open and are what follows): update `manage/page.tsx` to query/pass `status`, `expiresAt`, `version`, and launch flags (`cardExportOn`, `versionHistoryOn`, `postEventMemoryOn`); group surviving active Manage Center cards into **4 lifecycle sections** (`Customize & Setup`, `Guests & Share`, `Day-of & Operations`, `Insights & History`) with a persistent status pill (`Draft / Live / Expired`) and header `Preview` & `Checkout` actions (`CW-27`); hide stored-only (`Meals & Dietary`, placeholder `Seating` when `HOST_LOGS=off`) and `Integration required` (`Communications`, `Tickets & Donations`) cards from the launch grid; merge `Custom Questions` into `Registration & RSVP`; strip stored-only `registrationForm.deadline`/`allowPlusOne`/`confirmationMessage` inputs from `module-config-panel.tsx`, fix `AR-43` (`eventOperations.contactEmail` strict-schema mismatch at `module-config-panel.tsx` line 55, linking to Passcode/Privacy `CW-28`), fix `AR-47` (`streaming.platform` `<Select>` at `editor.tsx` line 284), and upgrade both `editor.tsx` lines 276 (`events[].startAt`) & 280 (`rsvp.deadline`) to `datetime-local` pickers; retire broken duplicate `secondary-events` panel (`AR-45`, missing required `startAt`) in favour of `config.events`; send `expectedVersion` from surviving Manage Center panels; unify Check-in on `/checkin` (`GUEST_PASS=on`) and break the `AR-46` circular opt-in dead-end by rendering the owner `checkInSettings` toggle directly on `/checkin` and Settings; turn `/dashboard/guests` into a thin chooser into per-invitation `/guests` while **preserving manual Mark as sent** (`updateGuestOperation`, `operation="sent"`) and the `Sent` KPI card on `/dashboard/invitations/[id]/guests`; surface `Checkout` (when unpaid), `Cards` (`CARD_EXPORT=on`), `History` (`VERSION_HISTORY=on`), and `Memories` (`POST_EVENT_MEMORY=on`). B.16: 3-tone WhatsApp message presets (Formal, Warm, Brief — ID & EN) with inline editor on `/guests`, `Not sent` / `Sent` filter chips reading `guests.sent_at`, and 1-click "Copy message + personal link" fallback kept strictly distinct from `marked as sent` (`D-098`). C6: Rust-only `sent_at` (`guest.sent` outbox) plus `reminded_at` / `thanked_at` and `/insights` "not yet sent" parity. E.4: capacity and a waiting list. The expired state of §9 for the host (DS-04) |
| States | **empty:** each list says what it will hold and offers the one action that fills it (no guests yet → add or import). **loading:** a route-level `loading.tsx` only below an access decision (D-073); two exist today (an invitation's routes; the console's activity). **error:** the route's `error.tsx` with a retry. **not found:** an invitation that is not yours looks exactly like one that does not exist |
| OWNER | the workspace's final visual design |

### 8.5 Administrator console
| | |
|---|---|
| Contract | `assertAuthorizedAdmin` on every action and on the catch-all page (A.1); the console is the fallback for payment (manual confirmation) and the reader of reconciliation (M6, M7) |
| EXISTS | Overview, Invitations, Customers, Orders, Coupons, Themes (catalog manifests and art review, read-only), Activity, Security, Account (`/general`; `/profile` redirects to `/general`), `console-filter-bar`, its own `error.tsx` and `not-found.tsx` |
| BUILD | M7: the provider's ids, the last verified state, "check with Mayar", payments for closed orders |
| States | a list is never empty without saying which filter is on; an action that changes money asks once and reports the order's new state from the server, never from the button |

### 8.6 The published invitation (guest page)
| State | Trigger (backend) | What a guest sees | Exists |
|---|---|---|---|
| Not public | the invitation is a draft, deleted, or does not exist | the not-found state; nothing reveals which of the three | EXISTS (`loadPublicInvitation` returns nothing) |
| Passcode | a passcode is set | the cover with a passcode field; share images are withheld | EXISTS (`passcode-gate`) |
| Live | published and `now ≤ expires_at` | the invitation with its reply form and guest book on a personal link | EXISTS |
| Module switched off | the host or a flag turned a module off | the section is absent or a short notice stands in its place | EXISTS (`SwitchedOffNotices`) |
| Reply saved | the reply writer accepted | the choice, shown as a word with its colour, and the way to change it | EXISTS |
| Reply refused | rate limit, a closed form, a replay | a plain sentence in place; the form keeps its values | EXISTS |
| **Expired (read-only)** | `now > expires_at` | the invitation stays readable; the reply form and the guest book are replaced by `ReadOnlyNotice`; nothing can be submitted | EXISTS (`contracts.md` §11) |
| Excluded category | the invitation's category is excluded | exactly the same as any other published invitation, for its active period | EXISTS; proven by F.14 |

Rules: no product chrome and no upsell on a guest page; the cover opens without JavaScript; music never starts before a tap; text never sits on a photo except names in ink.

## 9. State catalogue, tied to the backend

**E.3 (a), 2026-12-11.** With `OCCASION_PROFILES` enabled, the wizard, save summary and editor name the people and the occasion consistently. An anniversary asks for both partners and optionally the years together. A graduation or retirement asks for the person and optionally the school and class or the service details. A family arrival asks for parents and an optional announcement. A Community host sees the group and event, programme and lineup. A missing required name focuses the corresponding input; no event is added without a date. The existing cards, input labels, inline errors and pending, conflict and save states are reused. Other occasions in the browsing group open their own form rather than changing what the typed fields mean. The same occasion keeps its inline design choices.
| State | Caused by | Pattern | Accessibility |
|---|---|---|---|
| Loading | a navigation below an access decision | a skeleton of the screen's real layout in `loading.tsx`; never above the access check, so a stranger learns nothing (D-073) | `aria-busy` on the region; no spinner-only screens |
| Empty | a list query with no rows | one sentence on what belongs here and one action | the action is a real link or button, reachable by keyboard |
| Validation | a refusal with issues (creation, content) | the message beside the field, from the issue's path; a summary at the top when more than one | `aria-invalid`, `aria-describedby`; focus moves to the first invalid field |
| Conflict | `409` with the current version | "a newer version exists" with two explicit choices | announced in a live region |
| Not allowed | `403 THEME_NOT_ENTITLED`; a role without access | say what is needed, link to it | never a silent disabled button without a reason |
| Locked | `422 DESIGN_LOCKED` | "this template's design is fixed; nothing was changed" | the control is not offered in the first place |
| Not found | an unknown, private or excluded address | the surface's own not-found screen (root, dashboard, console). The root one imports nothing from the site (A.7) | a heading and a way back |
| Error | an unexpected failure | the route's `error.tsx` with retry; `global-error.tsx` as the last resort | the error is text, not colour |
| Success | a write was accepted | a quiet confirmation in place with what changed | `role="status"` |
| Pending payment | an order without a verified settlement | §8.3 | the deadline is text, not only a countdown |
| Expired (guest) | `now > expires_at` | §8.6 | the notice is the first thing in the reply section |
| Expired (host) | the same fact, on the host's screens | BUILD (DS-04): the list and the control centre say "active until <date>, now read-only for guests"; what a host may still do is the owner's Q-O22 | — |
| Gated / roadmap module | a Manage Center module whose backend or integration is not active at launch (`Communications`, `Tickets & Donations`, `Meals & Dietary`, placeholder `Seating` when `HOST_LOGS=off`) | BUILD (B.15, DS-09): omit the card from the launch Manage Center grid rather than rendering an inert or stored-only form | no dead-end link or misleading active control |
| Link copied (not yet marked sent) | host presses 1-click "Copy message + personal link" on `/dashboard/invitations/[id]/guests` (phone-less fallback or convenience copy) | BUILD (B.16, DS-10, D-098): local clipboard action only — announces `"Copied — not yet marked as sent"` beside the row's manual **Mark as sent** button; **never writes `guests.sent_at`** | `role="status"` live announcement; guest stays in `Not sent` until host presses Mark as sent |
| Marked as sent (`guests.sent_at`) | host presses manual **Mark as sent** (`updateGuestOperation`, `operation="sent"` on `BACKEND_ROSTER`; C6 adds Rust `guest.sent` outbox) | EXISTS on per-invitation `/guests` (preserved from `/dashboard/guests` in B.15, filtered in B.16, Rust-only in C6): row button toggles from `Mark as sent` to `Sent · Mark resent`, increments `Sent` KPI, moves row from `Not sent` to `Sent` | visible button label change + KPI count update; never implied by clipboard copy |
| Missing or invalid guest phone | `guestWhatsApp()` returns `{ hint: 'missing' }` or `{ hint: 'invalid' }` | BUILD (B.16, DS-10): missing phone renders 1-click "Copy message + personal link" (distinct from Mark as sent); invalid phone keeps an explicit amber text warning beside the row | `role="status"` on copy; plain text reason on invalid |
| Capacity full or waitlisted | reply writer returns `full` or `queued` under invitation row lock (planned `contracts/vectors/rsvp-capacity.json`, E.4) | BUILD (E.4, DS-12): guest sees explicit `"Event is full"` or `"Added to waitlist"` banner keeping submitted inputs; host roster shows `Waitlisted / Antrean` badge beside a one-click Promote action (using reply override, never auto-notifying silently) | `role="status"` / `role="alert"` paired with text label, never colour alone |
| Owner preview mode | host or member opens `/preview/[id]` | EXISTS (`app/preview/[id]`): quiet top preview bar naming draft/published state with direct `"Back to editor"` link; never indexed and never leaks product chrome onto `/i/[slug]` | landmark `role="region"` with clear return link |
| Virtual / hybrid event session | `events[].deliveryMode` set to `virtual` or `hybrid` (`CW-26`, E.3) | BUILD (E.3): guest event block omits physical-venue-only directions for `virtual` (showing calendar + `streaming.url` join action) and pairs venue map + online link for `hybrid` | 44 px link target (`min-h-11`); accessible label names the session |
| Date and time field (B.15, CW-23, CW-29) | the editor's event start (`events[].startAt`) and RSVP deadline (`rsvp.deadline`) | EXISTS (B.15 part 3, tree `3566a34`; `editor-datetime.tsx`): a labelled `datetime-local` picker with its zone beside the label (`WIB`, `WITA`, `WIT`, or the zone's own name), in the zone the stored value was saved in. Empty start: a hint in `text-slate-500`. Emptied deadline: a problem, `aria-invalid`, a `border-rose-400` border and a note in `text-rose-700` that says the save is refused (AR-55). A stored value nobody can read says so the same way | the note under the field, tied to it with `aria-describedby`; the page's save status line stays the one live region |
| Check-in opt-in disabled (`AR-46`) | `FLAG_GUEST_PASS=true` and `checkInSettings.enabled=false` on `/dashboard/invitations/[id]/checkin` | BUILD (B.15, DS-09): for **owner**, render an inline version-checked toggle (`Aktifkan check-in`, `Allow manual check-in`, `Require QR`) directly on `/checkin` (and in Manage Center Settings) instead of linking back to `/manage` in a dead-end loop; for **co-host / usher**, keep plain owner-action notice | `role="status"` when toggled on; keyboard-operable 44 px switch |

## 10. Accessibility and reduced motion
EXISTS: the focus-ring token is the ink (`--ring`); selection is janur behind ink; reply colours always with a word; `prefers-reduced-motion` switches `.inv-rise` off; a guest's reading mode (`data-reading="large"`) enlarges text and stops motion whatever the system setting; decorative icons are CSS masks that stay visible in forced-colours mode and in print; a "Skip to content" link on the public site; contrast is gated on rendered pages (`tools/template-harness/rendered-contrast.ts`: PASS only with no failing node and no unmeasured text).

BUILD, for every new screen: every form field has a visible label; errors are text; every action works by keyboard in a sensible order; a dialog traps and returns focus; status changes are announced; nothing depends on hover; touch targets are 44 px; the page is usable at 360 px wide and at 200 % zoom.

## 11. What is shared and what a category may change
| Shared by every active category (platform rules) | May differ by category |
|---|---|
| tokens, type, wordmark, shells, navigation, the state catalogue | the default design family a new invitation starts on (today, as mocks: Gapura for weddings, Riang for celebrations, Lontar for organisations) |
| the creation boundary, the editor's save contract, the design lock | the form profile: which names and facts the editor asks for (`Couple`, `Celebrant`, `Family arrival`, `Organisation`, `Community`; `category-crosswalk.md` §2). Today six internal event types; Phase E makes it five profiles |
| the guest page's shared blocks, reply and guest-book contracts, the expired state | the order of sections, from the family's manifest; whether a module is on by default (`reference/08-template-system-and-harness.md` §4); event format (`Single` vs `Multi-Session`, `In-person` / `Virtual` / `Hybrid` via `events[].deliveryMode` in `E.3`) |
| checkout, price tiers, the 12-month active period | workflows a niche needs: capacity and a waiting list for open events (`E.4`), `agenda[]` & `speakers[]` + organiser logo for Organisation/Community (`E.3`, `AR-44`), self-registration default for Community (`E.5`), child-photo access toggle for Celebrant (`D-038`) |
| the five catalog groups and their pages' structure (`aliases[]` in `B.1`) | each group page's showcase content (OWNER) |

A category never gets its own token, font, route shape, reply contract or payment rule.

## 12. Where the owner's final design plugs in
| The owner supplies | It plugs into | The contract it must keep |
|---|---|---|
| Final templates | a template manifest per template, validated by `pnpm harness` (`contracts.md` §10) | the manifest schema, declared and licensed assets, the byte budgets of `tools/template-harness/policy.ts`, the shared guest blocks, `data-section` on every section root |
| Final design families or their replacements | `FAMILY_IDS`, `FAMILY_MANIFESTS`, `FAMILY_LAYOUTS` | values only from `buildGuestView()`; colour only through palette tokens; two fonts |
| The public site's final pages | `components/site/`, `components/worlds/`, the route files under `app/` | the root layout, root not-found and global error import nothing from the site (A.7); every category shown is active (B.2) |
| The workspace's and console's final look | the route files and `components/dashboard/`, `components/admin/` | the states of §9; no change to a server action's inputs |
| A new token, font or motion tier | `app/globals.css`, `app/layout.tsx`, the family manifest | recorded in §2 to §4 of this file in the same change |

## 13. Gaps (DS- ids), each with its owner

**Current review, session 76.** This table replaces the status, not the observations, of the original register below. Earlier BUILD cells describe the historical contract. See [workflow coverage](coverage.md) and [fixture evidence](../worklog/2026-12-12-session-76-coverage.md). No new visual system or artwork was commissioned.

| ID | Present state | Evidence and next action |
|---|---|---|
| DS-01 | Source exit met, internationalization open | B.17 accepted. Do not remove the retained inventory. Translation, translated media and RTL layout are a distinct project. |
| DS-02 | Implemented across customer & admin chrome (Waves 1–4) | Semantic roles now cover schedule inputs, the Manage Center header, navigation and shared settings wrapper, and the nested question editor (`f5d7beb`, `tests/ds02-question-editor-roles.test.ts`). Session 79 Waves 1–4 extended semantic workspace and console roles across the admin and customer shells and shared primitives (`317cab6`), core user dashboard pages (`811c0b8`), and secondary user dashboard plus admin console pages (`1eb38b3`), pinned by `tests/ds02-admin-shell-roles.test.ts`, `tests/ds02-customer-dashboard-components.test.ts`, `tests/ds02-user-overview-pages.test.ts`, `tests/ds02-user-editor-ui.test.ts`, `tests/ds02-user-checkout-ui.test.ts`, `tests/ds02-user-guests-checkin-team.test.ts`, `tests/ds02-ds03-user-ops-pages.test.ts`, `tests/ds02-user-records-pages.test.ts`, `tests/ds02-admin-commerce-pages.test.ts`, `tests/ds02-admin-content-pages.test.ts` and `tests/ds02-admin-utility-pages.test.ts`. Theme designs remain mocks and untouched. |
| DS-03 | Implemented across customer & admin chrome (physical devices open) | The old back link measured 17 px high and header actions 40 px in the isolated render. Session 77: all 21 settings actions and labelled controls measured at least 44 px from 360 to 1280 px and at 200% root text size. Session 78 (`7f2051f`–`a3d6ebe`): customer shell, overview, invitations list, templates and profile measured and fixed to 44 px targets (guests and question editor already at 44). Session 79 Waves 1–4 (`317cab6`, `811c0b8`, `1eb38b3`) extended 44 px minimum touch targets and focus visibility across the admin shell and console primitives, shared dashboard primitives, core user flows (editor, checkout, guests, check-in, team), secondary user surfaces (cards, history, logs, memories, planner, receipts, wishes, workspace) and admin console pages. Open: physical-device verification on staging. |
| DS-04 | Partial, Q-O22 | Checked all three states: the guest restriction appears only after expiry and checkout only on drafts. No change to host rights. Reconcile other dashboard and editor states, renewals, notices and retention only after policy approval. |
| DS-05 | Implemented, rollout pending | Pricing and other entry paths are wired; E.7 still depends on the flag and real sign-up. |
| DS-06 | Owner decision | Light surface under a dark preference is current behavior. Do not invert guest artwork. A second platform palette needs review and contrast testing. |
| DS-07 | Partial, expanded per segment (Waves 2 & 4) | Previously two route-level loading files existed (`app/(customer)/dashboard/invitations/[id]/loading.tsx` and `app/(admin)/admin/[entry]/(console)/activity/loading.tsx`). Session 79 added six safe per-segment loading boundaries without introducing a dashboard-wide boundary that would turn `notFound()` responses into streamed 200s: `app/(customer)/dashboard/profile/loading.tsx` and `app/(customer)/dashboard/templates/loading.tsx` (`811c0b8`), plus `app/(admin)/admin/[entry]/(console)/announcements/loading.tsx`, `coupons/loading.tsx`, `invitations/loading.tsx` and `orders/loading.tsx` alongside refreshed `activity/loading.tsx` (`1eb38b3`). Never reveal role or record presence in a loading shell. |
| DS-08 | Implemented | Exclusions and existing refusal states covered by B.11–12. Recheck with the release writer. |
| DS-09 | Implemented | B.14–15: grouped live actions, version guards, single saveable settings fields, no second deadline, check-in opt-in and roster chooser. F.6 is separate. |
| DS-10 | Implemented locally | B.16: tone presets, copy fallback, sent filtering and social preview. Manual sent state only. C6 remains held. |
| DS-11 | Implemented locally | E.3: agenda, speakers, formats and post-event access. Profiles and photos are separately gated. |
| DS-12 | Implemented locally | E.4: full and waiting states, party preservation, host controls and promotion. No unsolicited notice. |
| DS-13 | AR-129 reviewed; AR-130 review due, AR-133 open | B.15/E.7: shared venue options, inline gap errors, two offset choices when needed and local reporting. Session 77 corrected the remaining legacy alias date disagreement: WIT can be the next day when Jakarta is not. Check real sign-up, runtime zone releases, devices and calendar clients before rollout. |

### Design supply is separate from rendering support

[The active catalog by form profile](coverage.md#does-each-audience-actually-have-a-choice) has just one example in 14 occasions, including 10 of the 12 Organisation occasions. A selector cannot offer a second same-occasion design where none exists. See the owner intake priorities there rather than changing coverage by relabeling a mock.

### Static triage on the session 76 implementation

Counts are **files with at least one match**, not violations. Scope: recursive TSX per directory. Direct colors: background, text, border, ring or gradient stops with white, black or a numbered standard palette. Small type: `text-xs` or explicit 9–13 px. Short height: `h-8` through `h-10` or corresponding minimum heights. Icons and non-interactive elements can match. The shared button, loaded CSS and real target boxes still require visual inspection.

| Directory | TSX | Direct colors | Small type | Short height |
|---|---:|---:|---:|---:|
| `app/(customer)` | 66 | 49 | 47 | 23 |
| `components/dashboard` | 9 | 9 | 9 | 8 |
| `app/(admin)` | 22 | 17 | 14 | 7 |
| `components/admin` | 1 | 1 | 1 | 1 |
| `app/create` | 7 | 0 | 2 | 0 |
| `components/invitation` | 20 | 1 | 14 | 3 |
| `components/site` | 21 | 0 | 0 | 0 |

The mobile trial, settings and edited schedule fit at 360 px. The observed correction from a skipped hour to a repeated hour briefly left an error on a valid choice; the wizard now clears it as the time fields change and ignores superseded preview results. This is scoped evidence, not a pass for every route or every WCAG criterion. Review queue: first keyboard/focus, target size, overflow and text scaling on editing and guest response; next dashboard status colors and small labels; then loading and empty states. Keep the owner’s art separate.

### Original session 13 observations (historical only)
| Id | Gap | Owner · step |
|---|---|---|
| DS-01 | Mixed languages on workspace screens | BUILD with the owner's copy · beside any workspace change |
| DS-02 | Raw palette classes on a few workspace screens | BUILD · when the screen is touched |
| DS-03 | The default button is 36 px; guest-facing and phone-first actions need 44 px | BUILD · every new control |
| DS-04 | The host's expired state is not designed: the list shows a date, the cards page says the period ended, nothing else changes | OWNER (Q-O22), then BUILD |
| DS-05 | `/pricing` has no create control of its own and the pre-sign-in wizard is off in the preview (FX-01) | BUILD · E.7; the flag's launch value is F.5 |
| DS-06 | No dark token set | OWNER |
| DS-07 | Route-level loading states exist on two route groups only | BUILD · with each screen, below its access check |
| DS-08 | The refusal for an excluded category. **Creation (B.11, built 2026-12-06): no new screen was designed.** The wizard, its preview and its save page answer the root not-found screen, exactly as for an unknown address (§9 "Not found"); the dashboard's catalog link and theme picker answer `/dashboard/templates?error=category`, which shows that page's existing `role="alert"` message ("That theme could not be used. Please pick another one."); the wizard's actions answer the existing field message for an unknown theme. **Pages (B.12, built 2026-12-07): no new screen either.** An excluded template's address and an excluded event-type address answer the same root not-found screen with status 404, in both languages; the page's title and metadata name nothing of the template. The administrator's console marks such a template "Excluded" and shows a short note where the public preview link would be, in the console's existing alert colours | DONE · B.11, B.12 |
| DS-09 | Manage Center renders stored-only / integration-required cards in a flat ungrouped grid, `manage/page.tsx` omits `status`/`expiresAt`/`version`/flag props, `module-config-panel.tsx` omits `expectedVersion`, renders a conflicting stored-only `registrationForm.deadline` beside raw ISO `editor.tsx` lines 276 & 280, submits invalid `eventOperations.contactEmail` (`AR-43`) and `secondaryEvents` without required `startAt` (`AR-45`), traps Check-in opt-in in a circular `/checkin → /manage → /checkin` dead-end (`AR-46`), renders free-text `streaming.platform` violating enum (`AR-47`), and `/dashboard/guests` duplicates the per-invitation roster (`navigation-map.md` N-1 to N-3, N-7, `D-098`, `D-100`, `D-101`) | BUILD · B.15 |
| DS-10 | WhatsApp template editing lacks 3-tone presets, `Not sent`/`Sent` filter chips, and phone-less copy fallback (`link copied` strictly distinct from `marked as sent` / `guests.sent_at`, `D-098`) on `/guests`; editor lacks live WhatsApp/Google OG link preview (`CW-20`, `CW-21`, `CW-24`) | BUILD · B.16 (and C6 for Rust-only `sent_at` outbox & `/insights` parity) |
| DS-11 | `editor.tsx` line 267 lacks UI controls for already-rendered `corporateProfile.agenda[]` & `speakers[]` (`AR-44`, `CW-30`), `editor.tsx` line 109 hides `greetings`/`postEvent` (`/memories` guest photo sharing) across all 15 corporate-mapped active categories (`AR-48`, `CW-35`), and `events[]` lacks optional `deliveryMode` (`in_person \| virtual \| hybrid`, `CW-26`) | BUILD · E.3 |
| DS-12 | Guest and host UI states for event capacity `full` and `queued` (waitlist + host promotion) are not built yet (`CW-29`) | BUILD · E.4 |
