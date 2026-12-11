<!-- SUMMARY (first 7 lines — greppable) -->
# wa-delivery.md — WhatsApp sharing
> WHAT: Manual invitation links, reminders, numerical digests and the boundary for any future provider.
> STATUS: Manual sharing implemented. Automatic delivery awaits Q-O18 and the sender decision in OPEN ITEM #1.
> OWNER: Operator
> DEPS: DATABASE_SCHEMA.md (wa_log, guests, conversations), PROJECT_OVERVIEW.md, build/open-questions.md
> GREP: whatsapp, wa.me, provider, webhook, revision, template, reminder, digest, B-018, D-050, Q-O18
> UPDATED: 2026-12-11 (English source, official-channel requirement); 2026-11-07 (B-034, I-29 and B-018)

## Channel decision
The July comparison discussed third-party gateways and the official channel's per-message pricing and template approval. The earlier unofficial proposal is superseded. The current product uses links chosen by the host. Automatic delivery is not approved; any future service must use the official platform, respect consent, approved templates and the applicable messaging window. Nothing in this document enables delivery.

## Manual sharing per guest (B-018, D-050)
`guestWhatsApp` in `lib/invitation/whatsapp.ts` is the sole personal link builder. The roster uses `components/dashboard/guest-whatsapp-action.tsx`. Since B.15, `/dashboard/guests` selects the invitation and `/dashboard/invitations/<id>/guests` holds its guest list.

- **Numbers:** normalize `08…`, `+62…`, `62…`, `0062…`, `8…` and `+62 (0)8…` to the same `628…` digits. An Indonesian mobile number has an 8 followed by 8–11 digits after 62. Accept explicit international prefixes `+` or `00` for other countries with 8–15 digits. Ignore spaces, dots, hyphens and parentheses. Reject letters and multiple plus signs.
- **Unavailable number:** show the invalid-number notice rather than a link. An empty number has no action; the row already explains that no WhatsApp number is available.
- **Message:** `whatsappTemplate` comes from the editor's WhatsApp section. `{name}` is the guest's name and `{link}` is the personal link, preferring the guest token (B-011). Previously stored placeholders remain supported. Append the link if omitted. An empty template uses the English default (ADR-O25).
- **User action:** the host chooses a guest and starts the conversation. A link is not a delivery receipt.
- **Reminders (B-034, session 31):** the unopened and unanswered lists on `/dashboard/invitations/<id>/insights` use the same builder, normalization, hint and message rules.
- **Daily digest (I-29):** `whatsAppShareLink(text)` produces `wa.me/?text=…` with counts only and no recipient. WhatsApp asks the host to select a destination. There is no second builder in `app/`, `components/` or `lib/`.

## Future provider boundary
If the owner approves delivery later, keep provider behavior behind `WhatsAppProvider`, separate from the invitation renderer. The proposed outbound record is `wa_log` with direction and delivery status. The proposed inbound revision channel would associate verified events with `conversations` and `messages` before handing them to the authorized revision flow in `ai-agents.md`. Neither is a current provider integration.

**OPEN ITEM #1:** the owner has not selected a shared platform sender or customer-managed sender accounts. The early customer-managed proposal called its association table `wa_devices`. That name is historical, not an approved schema. Do not enable automatic sending or provision sender infrastructure before the decision.
