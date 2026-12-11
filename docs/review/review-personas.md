<!-- SUMMARY (first 7 lines — greppable) -->
# review-personas.md — Guardian's review personas
> WHAT: The lenses Guardian reviews through at every milestone. The author is not the reviewer.
> STATUS: LIVE
> OWNER: Guardian
> DEPS: AGENT_WORKFLOW.md (four review points)
> GREP: review, persona, guardian, security, quality, checklist
> UPDATED: 2026-12-11 (sixty-second session: translated into English for step B.17, ADR-O25; no check changed. Before: 2026-07-14)

> A note of the translation (2026-12-11): items 3 and 4 name Midtrans, Prisma and Redis in their examples, as they were written on 2026-07-14. None of the three is in the stack today (AGENTS.md, Stack: QRIS and Stripe without an SDK, Drizzle, no Redis). The items are translated as written; bringing their examples up to date is Guardian's.

## When to review
Four points (from AGENT_WORKFLOW.md): research → plan → implementation → wrap-up.
Guardian (opus-4.8) reviews, and it MUST be a different session from the Operator that wrote the work.

## Personas (look at the code through each lens)
1. **Maintainability** — is the structure clear? The naming? Is there dead code or over-engineering? Are the config-driven templates kept that way?
2. **Code Quality** — DRY, error handling, edge cases, strong types (TS strict).
3. **Security** — input validation, the webhook signature (Midtrans), no secret in a URL or a log, no SQL injection (Prisma parameters), the role guard of auth (`/admin` vs `/customer`), moderation of uploaded photos.
4. **Performance** — N+1 queries, database indexes (slug, email, order_id), a rate limit on WhatsApp blasts, caching with Redis.
5. **AI Smells** — code that "looks right but is careless": functions nothing uses, comments that lie, tests that do not really test, AI output that the server does not validate again.
6. **Domain Expert (invitations and payment in Indonesia)** — is the one-time payment flow right? Is the webhook idempotent? Does the slug's collision guard work? Is expired → read-only right?

## Review output
- PASS / CHANGES NEEDED / BLOCK, and a list of findings per persona (severity: critical/major/minor).
- Critical and major findings must be fixed before the next phase.
- Guardian updates the system documents the work touched when it finds a mismatch.
