<!-- SUMMARY (first 7 lines — greppable) -->
# ai-agents.md — Design and revision assistants
> WHAT: Two proposed roles: collect and assemble customer-selected content, and propose verified revisions.
> STATUS: Specification only. Scope clarified in OPEN ITEM #2. Revision counting and messaging approval remain open.
> OWNER: Operator
> DEPS: DATABASE_SCHEMA.md (agent_tasks, invitation_versions), wa-delivery.md, design-agent.md, template-catalog.md
> GREP: ai, assistant, agent, design, revision, tool calling, versioning, confirmation, guardrails
> UPDATED: 2026-12-11 (English source and ADR-O46); original 2026-07-14

## Core rule
The assistant never generates invitation HTML. The deterministic renderer takes validated JSON configuration. Any change goes through a narrow, authorized operation so it can be previewed, checked and undone without breaking the layout.

## Design assistant
This is an intake and assembly role. Creative decisions belong to the customer. Collect choices and facts through a form or chat, validate them, assemble a draft and return it for review. Do not invent missing details, generate a replacement design or make unsolicited template, style or palette recommendations.

| Input | Customer decision | Assistant responsibility |
|---|---|---|
| Names, date, time and venue | Supply or confirm the facts | Validate without inventing or guessing |
| Template | Choose in the catalog | Show the catalog and use the selected design |
| Style, colors, assets | Choose from the design's supported options | Honor only explicit selections; never add paid assets automatically |
| Opening, introduction and other wording | Give direction and final approval | Draft only on request and allow editing. Religious text remains subject to the approved corpus rule. |

## Revision assistant (proposed WhatsApp channel)
A request such as “Move the ceremony to 10:00” is a proposed edit, not permission to publish arbitrary content. If the time or event is ambiguous, ask before applying a tool. Use strict structured inputs for a specific event time, supported design option or photo slot. Validate the target invitation, current permissions, allowed fields, types, ranges and asset ownership on the server. For example, a time change needs an event ID belonging to the invitation and a valid `HH:MM` time. A photo must pass the upload and moderation process. The original free color-change example is subject to the later design lock and ADR-O46: only explicit owner-provided options are eligible.

1. `propose_change` computes a diff on the server, creates a draft version and returns a summary with a preview. The live version stays unchanged.
2. The customer confirms that specific proposal. Require explicit confirmation for sensitive facts such as names and dates.
3. `apply_change(draft_id)` may activate the approved version at most once, after authorization, publication and payment checks. A premium preview is not a purchase.

Record the new `invitation_versions` entry and live state on application. The original design proposed marking agent-created versions with `created_by='ai-agent'`, retaining a privacy-scoped audit trail and allowing undo to a previous version. Follow current restore and design-lock rules. Limit changes per session and escalate requests outside the supported operations to a person.

The original allowance was three revisions, tracked by `revision_count`. OPEN ITEM #3 proposes counting a completed chat session, not individual fields. This is not approved. No automated WhatsApp channel is enabled; see `wa-delivery.md`.

## Scope and historical references
LangGraph was an early orchestration proposal, not a deployed dependency. Sales, promotion, after-sales and analytics assistants are outside the MVP. Early research referenced the OpenAI guides for function calling and structured outputs and the Anthropic tool-use documentation.
