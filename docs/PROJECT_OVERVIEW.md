<!-- SUMMARY (first 7 lines — greppable) -->
# PROJECT_OVERVIEW.md — Product decisions and architecture
> WHAT: The product brief, locked decisions and OPEN ITEMS. Later owner decisions in docs/build/decisions.md take precedence.
> STATUS: LIVE, with unresolved questions. No real template or provider acceptance implied.
> OWNER: Architect
> DEPS: DATABASE_SCHEMA.md, docs/systems/*, build/decisions.md, build/contracts.md
> GREP: decisions, panel, revisions, URL, prices, open items, expiry, competitor, asset bank
> UPDATED: 2026-12-16 UTC (session 79: all 30 remaining F.5 launch flags decided under ADR-O50 — 29 on, GUEST_READING off, 0 pending; runtime defaults unchanged; original brief 2026-07-16)

## Concept
A digital invitation service for Indonesia. Customers draft for free, pay once per invitation and use a self-service dashboard. This is not a subscription. The original list of weddings, birthdays, corporate events and family ceremonies was superseded on 2026-12-05 by ADR-O22. There are 23 active categories and four excluded ones, none hidden. See `build/decisions.md` §7 and `build/contracts.md` §9.

## Keep the three panels separate from one another and from the guest page
| Surface | URL | Audience | Access |
|---|---|---|---|
| Landing | `/` | Visitors and prospective customers | Public |
| Customer | `/dashboard/*` | Registered customers | Session required. After sign-in go to `/dashboard`, not a billing or subscription page. |
| Admin | Private `/admin/<entry>/*` | Internal team | Private entry, ADMIN role and optional email allowlist. Wrong entry returns 404. |
| Invitation | `/i/:slug/:guestSlug` | Guests | Personal link, subject to the invitation's access settings |

## Locked decisions and subsequent amendments
1. **One-time payment.** Verified payment status, never a browser redirect, is the authority. Midtrans was ruled out on 2026-07-27. QRIS is a standard, not a provider. The original implementation selected QRIS for IDR and Stripe for other orders. For launch, Mayar is the selected QRIS acquirer, manual confirmation is the rollback and cards remain closed. Country selects currency (Indonesia: IDR; otherwise USD), then currency selects the rail. No automatic account creation on payment: the order belongs to a signed-in user. See `systems/payment.md` and ADR-O26–27.
2. **Three revisions** via the proposed WhatsApp revision assistant. The original comparison was one to three at einvite and unlimited self-service at Invisimple. Around-the-clock assistance is a proposal, not a live service.
3. **Guest links.** The original plain-name path was `/i/wedding-andi/budi-santoso`, with a numeric suffix for collisions. It assumed a close circle of guests. The earlier no-token assumption is historical; use the current guest-link resolver for stored links.
4. **Guest slugs are unique per invitation.** `/wedding-andi/budi` and `/wedding-sari/budi` do not conflict.
5. **Twelve calendar months from first publication**, without pauses or extensions (ADR-O24, `build/contracts.md` §11). Expired invitations remain readable, but replies and guestbook writes close. Extension terms and the host experience are unresolved (Q-O22). See the retention policy before making promises about data storage.
6. **WhatsApp:** the original July cost comparison included Fonnte at Rp0–25,000/month behind a `WhatsAppProvider` abstraction. That proposal is superseded. Use sharing links only; automatic delivery awaits Q-O18 and must use the official channel.
7. **Initial assistant scope:** design and revision only. Sales, promotions, after-sales and analytics assistants would come later.
8. **Configuration-driven templates.** One renderer, many data configurations, not bespoke code per design. The owner supplies the real designs. Under ADR-O46 and ADR-O48 only declared slots may offer alternatives. The new visual libraries include backgrounds, objects, ornaments, textures and motion in one mood. Both included and premium choices have motion. ADR-O49 keeps the permanent register and technical identifiers on the server. Use short public codes in the editor and declarative, section-bound layers for moving assets. `/theme-studio` is a development-only example, not the customer checkout. Hosts can preview any choice before purchase; a subtle watermark marks premium selections. The price adds each distinct selected premium asset at a discount. Current mocks have no asset offers. See `systems/template-catalog.md`.
9. **Returning customers:** one account per email, multiple invitations. Each new invitation requires its own order to activate.
10. **Canonical customer route:** `/dashboard` after registration or sign-in. The verified server identity determines ownership; no `/customer` prefix.
11. **Admin discovery:** only through `ADMIN_ENTRY_PATH` and server-side authorization. `/admin` and incorrect entries return 404. `ADMIN_ALLOWED_EMAILS` can restrict access further.

## OPEN ITEMS (owner decisions, not assumptions)
- **#1 WhatsApp sender:** one platform number is simpler but unfamiliar to guests; customer-owned numbers require onboarding and account association. The early proposal called the latter table `wa_devices`. Neither option is authorized for automatic delivery; Q-O18 governs.
- **#2 Design assistant MVP:** clarified 2026-07-15. The customer chooses template, style and palette. The assistant may gather preferences, validate facts, assemble configuration and suggest copy for approval. It must not substitute its own design choices or generate a design from scratch. See `systems/ai-agents.md`.
- **#3 Definition of a revision:** a completed chat session with multiple edits has been proposed as one use, not a charge per field. Not approved.
- **Asset bank:** actual designs, licensed assets and per-asset standalone and discounted prices are still to come. No production prices inferred from fixtures.

## Launch flag matrix (F.5)

**Owner decisions complete (32 of 32 decided, 0 pending); staging proof and go/no-go remain separate.** Default is the application value without an override, not permission to ship. Launch records an explicit owner decision only. A pending entry blocks F.5 even if its default looks reasonable. The two earlier off decisions follow ADR-O26 and ADR-O33 while their conditions remain in effect, and the remaining 30 decisions follow ADR-O50 (29 on, `GUEST_READING` off). See `build/production-runbook.md` §7 for the check and `build/decisions.md` for the decisions. Keep the rows together in the owner table in `build/decisions.md` §2. Keep both evidence documents in plain Markdown: one exact heading per table, unindented rows, no HTML wrappers, block comments or fenced examples. A standalone one-line summary comment is allowed. Keep owner IDs unique, including earlier plain-text entries. Keep both outer pipes on each row and use ordinary, unescaped column separators. Use three cells for every row of the owner table and a bold decision ID for each approval. Put only standalone bindings in the corresponding owner decision's status cell, such as F.5: `FLAG_CARD_RAIL=off`. Separate multiple bindings with a semicolon. A draft, a mention in prose, a malformed binding or an unrelated decision ID cannot stand in for approval. The operator must also verify the running engine separately; preflight compares its occasion profile setting with the web configuration.

| Flag | Default | Launch | Decision | What to verify before relying on the setting |
|---|---|---|---|---|
| CARD_RAIL | off | off | ADR-O26 | Keep international card collection closed. No USD order while closed. |
| GUEST_CALENDAR | on | on | ADR-O50 | Event dates and calendar exports across time zones. |
| OPAQUE_GUEST_LINKS | off | on | ADR-O50 | F.2: decide new links; keep existing links working. |
| RSVP_MAYBE | on | on | ADR-O50 | Confirm the tentative response and its reporting. |
| RSVP_QUESTIONS | on | on | ADR-O50 | Confirm custom fields and retained answers. |
| RSVP_PER_EVENT | on | on | ADR-O50 | Check multi-event capacity and per-event replies. |
| INVITE_ONLY_EVENTS | on | on | ADR-O50 | Confirm restricted events stay private on general links. |
| GUEST_MUSIC | on | on | ADR-O50 | Playback only after a gesture; check music rights. |
| DEFAULT_FAMILY | on | on | ADR-O50 | Verify new designs and existing invitations separately. |
| GUEST_LANGUAGE | off | off | ADR-O33 | No language picker until the translation system exists. |
| GUEST_SHARE | on | on | ADR-O50 | Public invitation link only, never a personal link. |
| GUEST_READING | on | off | ADR-O50 | Keep large-text reading toggle off on guest pages. |
| CARD_EXPORT | on | on | ADR-O50 | Personal print cards remain owner-only. |
| GUEST_MAP | on | on | ADR-O50 | No external map request before a guest asks. |
| VERSION_HISTORY | on | on | ADR-O50 | F.14: old versions restore without changing design rights. |
| GUEST_PASSCODE | on | on | ADR-O50 | Confirm protected invitations stay gated on every surface. |
| POST_EVENT_MEMORY | off | on | ADR-O50 | F.1: approve guest photo notice, retention and moderation. |
| IMAGE_VARIANTS | on | on | ADR-O50 | F.15: confirm scheduled processing and fallback to originals. |
| GUEST_IMPORT | on | on | ADR-O50 | Confirm consent, preview and undo on both writers. |
| SELF_REGISTRATION | off | on | ADR-O50 | F.1: approve collection notice and test the request queue. |
| EDITOR_AUTOSAVE | off | on | ADR-O50 | F.4: real-account save, conflict and preview round trip. |
| CREATION_WIZARD | off | on | ADR-O50 | E.7: a real sign-up preserves the draft. |
| GUEST_PASS | off | on | ADR-O50 | F.4: scan, offline replay, manual entry and desk counts. |
| TEAM_ACCESS | off | on | ADR-O50 | F.4: verify co-host, usher and revoked access. |
| HOST_LOGS | off | on | ADR-O50 | F.6: one seating list for the screen and export. |
| WISHES_BOOK | off | on | ADR-O50 | Verify owner-only PDF and excluded private data; add one default designed PDF theme later. |
| INVITATION_DELETION | off | on | ADR-O50 | F.1 and F.15: retention, restore window and scheduled purge. |
| RECEIPTS | off | on | ADR-O50 | F.15: prove issuance independently of receipt visibility. |
| COUPONS | off | on | ADR-O50 | M5: expired orders release reservations. |
| WORKSPACES | off | on | ADR-O50 | F.4: membership, client boundaries and revocation. |
| GUEST_WRITE_LIMITS | on | on | ADR-O50 | Confirm limits and trusted address handling on the target stack. |
| OCCASION_PROFILES | off | on | ADR-O50 | C4: verify creation, editing and rollback on the engine. |

## Competitor snapshot (July 2026, historical research only)
| Platform | Price | Active period | Revisions | Per-guest URL | AI |
|---|---|---|---|---|---|
| Invisimple | Rp79,000+ | 10–12 months | Unlimited self-service | Placeholder | Not observed |
| einvite.id | Rp99,000–575,000 | Unknown | 1–3 | Per couple | Not observed |
| Kundangi | Rp100,000 | 2 months | Self-service | Not observed | Not observed |
| Digimo | Rp89,000–143,000 | Unknown | Unknown | Not observed | Not observed |
| toinvites | Unknown | Unknown | One click | Per invitation | Not observed |

The July study identified personal links with tracking, messaging-based revisions and per-guest analytics as possible differentiators. This was a limited comparison, not a claim about every competitor.
