<!-- SUMMARY (first 7 lines — greppable) -->
# PROJECT_OVERVIEW.md — Product decisions and architecture
> WHAT: The product brief, locked decisions and OPEN ITEMS. Later owner decisions in docs/build/decisions.md take precedence.
> STATUS: LIVE, with unresolved questions. No real template or provider acceptance implied.
> OWNER: Architect
> DEPS: DATABASE_SCHEMA.md, docs/systems/*, build/decisions.md, build/contracts.md
> GREP: decisions, panel, revisions, URL, prices, open items, expiry, competitor, asset bank
> UPDATED: 2026-12-11 (English source, current decisions and ADR-O46; original brief 2026-07-16)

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
8. **Configuration-driven templates.** One renderer, many data configurations, not bespoke code per design. The owner supplies the real designs. Under ADR-O46 only declared slots may offer alternative fonts, frames and animations. Hosts can preview any choice before purchase; a subtle watermark marks premium selections. The price adds each distinct selected premium asset at a discount. Current mocks have no asset offers. See `systems/template-catalog.md`.
9. **Returning customers:** one account per email, multiple invitations. Each new invitation requires its own order to activate.
10. **Canonical customer route:** `/dashboard` after registration or sign-in. The verified server identity determines ownership; no `/customer` prefix.
11. **Admin discovery:** only through `ADMIN_ENTRY_PATH` and server-side authorization. `/admin` and incorrect entries return 404. `ADMIN_ALLOWED_EMAILS` can restrict access further.

## OPEN ITEMS (owner decisions, not assumptions)
- **#1 WhatsApp sender:** one platform number is simpler but unfamiliar to guests; customer-owned numbers require onboarding and account association. The early proposal called the latter table `wa_devices`. Neither option is authorized for automatic delivery; Q-O18 governs.
- **#2 Design assistant MVP:** clarified 2026-07-15. The customer chooses template, style and palette. The assistant may gather preferences, validate facts, assemble configuration and suggest copy for approval. It must not substitute its own design choices or generate a design from scratch. See `systems/ai-agents.md`.
- **#3 Definition of a revision:** a completed chat session with multiple edits has been proposed as one use, not a charge per field. Not approved.
- **Asset bank:** actual designs, licensed assets and per-asset standalone and discounted prices are still to come. No production prices inferred from fixtures.

## Competitor snapshot (July 2026, historical research only)
| Platform | Price | Active period | Revisions | Per-guest URL | AI |
|---|---|---|---|---|---|
| Invisimple | Rp79,000+ | 10–12 months | Unlimited self-service | Placeholder | Not observed |
| einvite.id | Rp99,000–575,000 | Unknown | 1–3 | Per couple | Not observed |
| Kundangi | Rp100,000 | 2 months | Self-service | Not observed | Not observed |
| Digimo | Rp89,000–143,000 | Unknown | Unknown | Not observed | Not observed |
| toinvites | Unknown | Unknown | One click | Per invitation | Not observed |

The July study identified personal links with tracking, messaging-based revisions and per-guest analytics as possible differentiators. This was a limited comparison, not a claim about every competitor.
