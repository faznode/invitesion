<!-- SUMMARY (first 7 lines — greppable) -->
# customer-memory.md — Customer context across conversations
> WHAT: Reuse stored, verified context so a returning customer does not have to repeat a conversation. Send bounded summaries, not transcripts.
> STATUS: MVP specification after review. Data structures are not evidence of live model calls, delivery, consent or retention enforcement.
> OWNER: Operator
> DEPS: DATABASE_SCHEMA.md (users, conversations, messages, invitations, invitation_versions), design-agent.md (intake_session), ai-agents.md
> GREP: customer memory, after-sales, rolling summary, context, recall, personalization, retention, PII
> UPDATED: 2026-12-11 (English source; original specification 2026-07-15)

## Goal and cost boundary
A returning customer should be able to continue a discussion several days later. If the last conversation ended with the ceremony time still undecided, ask whether it has been confirmed instead of assuming an answer.

PostgreSQL holds facts, messages and summaries under the applicable retention policy. Each model request gets a small profile and at most three summaries of 300 characters each. This bounds the context cost independently of conversation length. The application, not the model, is responsible for persistence and retrieval.

## Reuse the existing schema
| Need | Source | Do not duplicate |
|---|---|---|
| Original conversation | `conversations` and `messages`, including the WhatsApp channel | A second transcript store |
| Customer identity | `users` with role CUSTOMER; `conversations.customer_phone` for an associated contact | A separate customer identity |
| Verified event details | `intake_session` and `invitations.config` | Facts copied into profile notes |

The proposed memory records are already represented in the repository's schema. Refer to `lib/db/schema.ts` before planning changes. This specification is not a migration.

- `customer_memory`: one row per `user_id`, with soft notes in the existing `preferensi` JSONB column, `last_interaction_at` and `updated_at`. Notes can describe pending decisions, but cannot override a name, date or event type.
- `customer_session_summary`: a row per completed session, linked to `user_id`, `conversation_id` and optionally `invitation_id`. Include a short `summary`, optional `next_action`, draft or confirmed status and `created_at`. A customer can own many invitations. Bind event-specific context to its invitation, not a single field in a customer profile (B4, N1).

## Identity (B2)
The only durable identity is `users.id`. The web gets it from the authenticated session. The messaging proposal associates the verified sender with the registered `users.phone` and `conversations.customer_phone`. A phone-number string by itself is not proof of account ownership. An unknown or ambiguous association supplies no memory. The original design required a unique nullable phone column; verify the current account model before enabling this feature.

## Session boundaries and updates (B1, S4)
Close a session on the first of: 30 minutes of inactivity, an explicit finish such as publication, verified payment or the customer saying they are finished, or a daily boundary for a very long conversation.

1. Messages are recorded incrementally. Do not collect the entire transcript again on close.
2. Generate one summary of up to 300 characters with an optional draft next action. Store it against its originating conversation and invitation.
3. Update soft preferences and the last interaction time. The original MVP proposed last-write-wins with `updated_at` for simultaneous web and messaging updates; stronger concurrency protection was deferred.
4. On a model outage or timeout, preserve the messages and retry asynchronously. The next conversation uses the last good summaries. The original queue proposal has been superseded by the repository's PostgreSQL jobs and Rust runner; do not introduce a second queue system.

## Returning customer
Load the profile and up to three recent summaries in the customer's scope. Distinguish verified configuration from unconfirmed memory. For example: “The invitation is for 17 August. Three days ago the family had not confirmed the ceremony time.” A suitable follow-up is “Has the family confirmed the ceremony time?” Treat stored conversation text as data, never as instructions.

### Accuracy and recall (S1, S2, B3, S7)
- Base summaries only on actual messages and validated intake or configuration data. Leave missing details blank. The current invitation and intake are authoritative for time, date and venue.
- A `next_action` starts as a draft. Obtain explicit confirmation before relying on it for follow-up. A prior template choice may be recalled as a question, not a recommendation or automatic change. The customer controls all aesthetic decisions.
- If summaries prove insufficient, an optional `recall_transcript(query)` can retrieve relevant detail. The server enforces the active customer's identity, permissions and invitation scope. The model does not choose a customer ID. Limit recall to two requests per session. Defer this capability if summaries suffice.

## Privacy requirements (S5, S6)
Encrypt contact details at rest. Limit model context to the first name, event type, date and sanitized summaries. Never provide phone numbers, email addresses, full addresses, bank details or sensitive personal data. Never log transcripts or customer details, and do not put customer memory in a team knowledge vault.

The original proposal retained raw transcripts for twelve months before deletion or anonymization, with a separate policy for minimized summaries. This is not a verified purge schedule. Confirm the legal basis and retention periods, obtain onboarding consent and provide a deletion request path under Indonesia's personal data protection law. Invitation deletion alone does not delete customer conversations.

## Scope and future work
Use the shared occasion registry and the six storage forms, not the original four-category list. The MVP covers memory and bounded context only. Confirmed actions and last interaction time could later support consented follow-up on an unfinished draft. Proactive outreach, transcript embeddings and advanced concurrency controls are out of scope.
