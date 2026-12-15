<!-- SUMMARY (first 7 lines — greppable) -->
# Invitesion · what is built and what still blocks launch
> WHAT: A crosswalk of every A–F step, every adopted competitor workflow, release dependencies and gaps in international scope. The plan and runbook still govern execution.
> STATUS: NO-GO. Session 77: review through AR-129 and follow-up implementation through 4aeb082. C and D remain held. No provider, legal, staging or commercial acceptance.
> OWNER: Engineering maintains coverage. The owner holds C and D and approves the release.
> DEPS: phases.md, progress.md, verification-register.md, comparison-matrix.md, design-system.md, production-runbook.md
> GREP: session 76, coverage, international, blockers, AR-126, AR-127, AR-128, CW, DS
> UPDATED: 2026-12-12 UTC

## Answer for the owner

**No. Even excluding C and D, 16 plan steps are not closed.** Of 75 unique step IDs, 20 belong to the two holds. Of the other 55, 39 meet their recorded local exits (A.1–15, B.1–18, E.1–6). E.7 has working code but lacks real sign-up acceptance and launch settings. All 15 F steps have outstanding work. Some require code, others require policy, evidence or an actual release. This is not a feature percentage: a runbook and a customer-facing editor each count as one step. C5 appears twice in the plan but counts once. The two holds include work already built; they do not mean 20 entirely missing features.

**What a person can do today:** explore templates and pricing, start a draft, edit a schedule and content, manage invitations, and try guest operations in the local fixture. **What a company can additionally exercise:** branded event details, sessions, speakers, restricted events, capacity and team operations, depending on settings. The production service is not open. Enabling a demo switch is not the same as making these features generally available. In particular the wizard, profile-based creation, team access, managed workspaces and guest passes default off. The 64 current designs are examples; 53 are offered to the host in the 23 active categories. No licensed commercial collection has been accepted.

The [session 76 worksheet](../worklog/2026-12-12-session-76-coverage.md) and [session 77 review](../worklog/2026-12-12-session-77-venue-review.md) separate new tests from inherited proof. The [live ledger](progress.md#3-ledger) records historical exits; the [verification register](verification-register.md#2-checks-since-2026-12-05-newest-first) pins runs to their exact inputs. This crosswalk supersedes early *status descriptions*, not the requirements in [phases](phases.md), [contracts](contracts.md) or [acceptance gates](acceptance-gates.md). A test reference below is a way to inspect behavior, not a claim that every journey was exercised with real users this session.

## Step ledger

Each ID occurs in the first column once. Complete means the recorded **local step exit**, not deployment. Held means the owner explicitly paused the whole track regardless of partial progress. Open includes unaccepted implementations and future operations. A present switch is never counted as owner consent.

| Step | State | Implementation or available evidence | What is left and who verifies it |
|---|---|---|---|
| A.1, A.2, A.3 | Complete | Admin role boundary, package manager pin, workspace database check outside the build. | Preserve these checks on each candidate. |
| A.4, A.5, A.6 | Complete | Browser and Rust tools, single-tree backend baseline `50f4bd7`, build independent of the archived research. | New release jobs must run on the candidate, not the baseline. |
| A.7, A.8 | Complete | Full product job `7276835` passed 19/19, gallery 253/253. Four original fixture chains recorded; later flows extend them. | Repeat on the candidate. Fixture flows are not F.4. |
| A.9, A.10, A.11 | Complete | Link-check scope, toolchain pin and two-clock test job. | Keep the same tests on both clocks. |
| A.12, A.13, A.14, A.15 | Complete | Recovery with and without Git, database environment isolation, preview/build guard. | Operational transfer risk remains separate. |
| B.1, B.2, B.3, B.4, B.5 | Complete | Registry, audience and showcase rules, filtered theme switching, pricing cleanup, robots and sitemap. `lib/occasions/registry.ts`, `tests/b5-robots-sitemap.test.ts`. | Keep the four exclusions and public link checks on real designs. |
| B.6, B.7, B.9, B.10 | Complete | Both write paths honor design locks; storage-less production start refused; discovery and authorization checks. | Prove real storage and roles in F.4. |
| B.8, B.18 | Complete | Country selects currency. One IDR list, market USD quote, card collection closed. `tests/fx-quote.test.ts`. | No international collection inferred from quoting. |
| B.11, B.12, B.13 | Complete | No excluded creation or public catalog pages. Twelve calendar months from first publication. Tests cover expiry boundary and old links. | Prove existing data in F.14; host policy is still Q-O22. |
| B.14, B.15, B.16 | Complete | First-run and saved readiness, four lifecycle groups, working settings, roster and share controls. Sessions 76–77: venue days, legacy labels, larger Manage Center targets and confirmation of versioned panel saves. [Review evidence](../worklog/2026-12-12-session-77-venue-review.md#host-controls-and-save-recovery). | C6 owns new facts. F.4 owns role and interaction acceptance. |
| B.17 | Complete | ADR-O47 accepts 133 retained lines in 35 files, zero flagged names. | English source is not a localization product. |
| C0 | Held | Private deployment kit and preflight exist. Nothing deployed. | Owner: host, domain, staging, Cloudflare zone verification and operating plan (Q-O15/17/26). |
| C1, C2, C3, C4 | Held | Engine implementations and fixtures for views, replies/wishes, roster/desk and content/creation. | Operator: switch in approved order and test each writer and rollback, including profile parity. |
| C5 | Held | Settlement writer exists. | Needs the provider track through M12 before the production cutover. |
| C6 | Held | Existing sent, opened, RSVP and check-in state. | Remaining proposed reminder, thanks, outbox and reporting parity belong to this hold. Do not treat copying as sending. |
| C7 | Held | There are still switchable paths. | Prove production refusal of old writers for every moved domain; preview policy separate. |
| M1, M2, M8 | Held | Provider columns and TypeScript adapter plus fictional cases exist. | D: owner and provider access Q-O14, target writer decision, actual sandbox answers and parity. No live provider call. |
| M3, M4 | Held | Waiting-state wording and settled transaction ID persistence exist. | D: finish hosted request/resume and provider-verified settlement. A redirect is not payment. |
| M5, M6, M7 | Held | Manual fallback is not automation. | D: verified expiry and coupon release, reconciliation, exceptions and operator recheck. |
| M9, M10, M11, M12 | Held | Local payment, publishing and receipt checks do not establish provider behavior. | D: confirm QRIS-only configuration Q-O20, one activation and receipt, duplicate/late/out-of-order cases, record actual answers. |
| E.1, E.2, E.3 | Complete | Five profiles, persistent occasion ID, compatible forms, event formats and programme data. 98 profile checks on `96fb0fe`. | Rollout requires matching switches in C4/F.5. |
| E.4 | Complete | Capacity, refuse or queue, party-preserving promotion, host overrides, later stale notice fix. `scripts/verify-rsvp-capacity.ts`. | No automatic messaging. Promotion notifications were not commissioned. |
| E.5, E.6 | Complete | Community registration entry and readiness, 16 audience pages linked to active categories. | Registration defaults off. Notice and moderation acceptance remain. |
| E.7 | Open | Home, pricing, catalog, category and theme entry, trial without a row, optional date, confirmation, fixture saves and home budget. Session 76 extends venue time support. | Real Clerk registration must preserve fields, design, date/zone and one draft across return. Requires staging, C4, F.4 and F.5. |
| F.1 | Open | Legal pages are not approved notices. | Owner and counsel: tracked opens, host disclosure, processor and email transfer, guest registration, photo consent, retention and purge. Connect approved copy to affected features and add notice checks. |
| F.2 | Open | Opaque-link option, compatibility for issued links, private defaults for new gifts. `scripts/gift-privacy-dry-run.sql` counts risk groups only. | After F.1 decide new links and policy for prior details. Review authorized staging counts and old versions. Only then implement approved changes or notification, with rollback and audit. No backfill performed. |
| F.3 | Open | Report-only CSP path exists. | Staging operator: agree observation window, resolve reports, enforce, prove clean operation and rollback. |
| F.4 | Open | Fixture identities and protected-photo rehearsal exist. | After C7, D, F.1 and F.5 use real accounts for all signed-in flows including admin, revoked staff, private uploads and byte-verified child-photo migration. |
| F.5 | Open | Actual matrix: 32 rows, 0 pending, 29 approved on (ADR-O50), 3 approved off (ADR-O26, ADR-O33, ADR-O50), 0 discrepancies. | Staging acceptance and check of both running services with the 15 environment overrides (`14 on` + `FLAG_GUEST_READING=off`). Web checker alone is insufficient. |
| F.6 | Open | Relational seating exists alongside legacy import. | After F.3 remove the old import in sequence; compare live table list and CSV. Not just verification. |
| F.7 | Open | [Operator rehearsal draft](../systems/payment.md#f7-operator-rehearsal) prepared; not walked through. | After M7, operator walkthrough: confirm, close, recheck, late/mismatched/method exceptions and webhook outage. |
| F.8 | Open | Local migration checks exist. | After F.4 rehearse target migration, previous release smoke and each alert with timestamps and thresholds. |
| F.13, F.14, F.15 | Open | Synthetic recovery protects the procedure, not real data. | Rehearse off-host database **and uploads** restore, old links/versions/expiry on each writer, scheduled receipts, images, purge, expiry and reconciliation with an alert drill. |
| F.10 | Open | No approved release tree. | All 11 [runbook](production-runbook.md) §8 items, no unresolved P1, four full jobs on one tree, real staging and sandbox proof, rollback owner and recorded go/no-go. |
| F.11 | Open | No production deployment. | Owner or operator: back up, deploy only the approved tree, repeat production checks and pre-payment smoke. |
| F.9 | Open | No real transaction. | Only after F.11: owner conducts the small live transaction and verifies receipt, reconciliation, refund status and guest path. Not delegated here. |
| F.12 | Open | No first day to observe. | Operator: monitor first day, investigate alerts and reconcile against provider. |

## Competitor workflow crosswalk

The 16 numbers below match [the original comparison](comparison-matrix.md#2-complete-workflow-comparison-matrix-16-workflows). Findings are from the [maintained research](competitor-workflows.md), not a fresh vendor inspection. Across the 12 authorized targets, seven were inspected signed in, two were paywalled and three did not complete sign-in. Vendor documentation and public observations cannot prove checkout or delivery behind a wall. The owner excluded Zola from later work. No third-party code, artwork or copy was imported.

| Journey | Findings | Current Invitesion path and evidence | Delta, disposition or acceptance |
|---|---|---|---|
| 1. Discover and try | CW-02, CW-07, CW-15, CW-16, CW-17 | Public browse and price pages → occasion → design → trial → sign-in to save. `tests/e7-a-trial-writes-no-row.test.ts`. | E.7 flag off by default. No premature phone capture. Real sign-up unverified. |
| 2. First run | CW-19, CW-24 | Empty host → theme → draft, stored-field readiness. `tests/b14-first-run-readiness.test.ts`. | Fixture path works; verify sign-in and absence of duplicate drafts on staging. |
| 3. Categories | CW-01, CW-14, CW-26, CW-33 | One engine, five profiles, 23 active categories, aliases and in-person/online/hybrid. `tests/e3-profile-creation.test.ts`. | No separate niche apps, appointment slots or additional hidden categories. Profile rollout gated. |
| 4. Pricing and activation | CW-03, CW-13, CW-31 | Free drafting, owner order, one-time verified payment. `tests/b041-theme-entitlement.test.ts`. | Keep ad-free model. D and C5 held. USD quoting does not unblock foreign purchases. |
| 5. Editing and preview | CW-21, CW-23, CW-30, CW-34, CW-35 | Version checks, preview/metadata, agenda, speakers, logo, history, moderated memories. `tests/b16-link-preview.test.ts`, `tests/e3-ar44-programme-on-a-public-page.test.ts`. | No free-form design override. Autosave, guest uploads and restoration need acceptance. |
| 6. Switching a design | CW-03, CW-34 | Own-occasion switch, content preservation and entitlement. `tests/adr-o37-theme-switch-own-occasion.test.ts`. | Asset package configuration is not production editor selection, licensing or sale. |
| 7. Manage Center | CW-27, CW-28, CW-36 | Grouped live modules, versioned settings, check-in path, publication status. `tests/b15-manage-center-groups.test.ts`. | Stored-only features intentionally not advertised. New venue selector and expiry notice; see design review. |
| 8. Guest roster | CW-10, CW-11, CW-20 | Per-invitation roster, import, personal links, registration queue and host override. `tests/b033-roster-rules.test.ts`, `tests/e5-self-registration-entry.test.ts`. | Consent, import undo, open registration and access need staging. Group labels are not a household relationship model. |
| 9. Sharing | CW-20, CW-24 | Three tone presets, preview, phone-free copy, explicit sent state and filters. `tests/b16-sent-filter.test.ts`. | Manual only. Copying is not delivery. C6 holds writer parity. |
| 10. Replies and exports | CW-04, CW-10, CW-23, CW-29 | Conditional questions, per-session replies, guestbook moderation and private exports. `tests/b027-questions.test.ts`, `tests/i22-wishes-book.test.ts`. | No public guest directory. Verify deadlines, export privacy, writes and host counts together. |
| 11. Full events | CW-05, CW-09, CW-29 | Atomic seat assignment, waiting status, whole parties, promotion after changed limits. `tests/e4-rsvp-waiting.test.ts`. | Verify real roles, last-seat contention and notice transitions on the selected writer. |
| 12. Follow-up | CW-08, CW-12, CW-32 | Daily opens, unanswered/unopened lists and individual sharing. `tests/b034-host-analytics.test.ts`. | C6 and Q-O18. No unattended sending or campaign system. |
| 13. Reception | CW-22, CW-31, CW-36 | Browser passes, desk/manual and offline paths, seating and private logs. `tests/b024-guest-pass.test.ts`, `tests/g045-host-logs.test.ts`. | C3, F.4–6; no event kiosk or badge printer. |
| 14. Gifts and cards | CW-22, CW-25 | Gift audience projection, protected host QR image, printable guest cards. `tests/b026-gift-privacy.test.ts`, `tests/g055-print-card.test.ts`. | F.2; no gifts marketplace, custody, donations or guest ticket checkout. |
| 15. Teams and agencies | CW-22, CW-25, CW-31 | Owner, co-host, usher and client workspaces. `tests/g044-team-access.test.ts`, `tests/g052-workspaces.test.ts`. | Flags off by default. Verify access removal and client isolation. Granular enterprise role builder and SSO deferred. |
| 16. Lifecycle | CW-06, CW-18, CW-25 | Account and per-invitation lifecycle, calendar-month expiry, guest read-only state and retention paths. `tests/b13-active-period.test.ts`, `tests/b031-retention.test.ts`. | Server-side flags, not per-user experiments. Renewal, reminders, post-expiry host rights and retention still unresolved. |

## Does each audience actually have a choice?

Every active occasion can start a draft. That is **not** the same as having multiple designs, both tiers or a final licensed design. This is the mock catalog at `317565a`, grouped by the five **form profiles**, not the five navigation groups. The existing `lib/invitation/theme-entitlement.ts` rule maps the 26 internal free entries to Standard, the 21 premium and six signature entries to Premium. A Standard design does **not** mean free activation.

| Form profile | Active occasions and number of sample designs | Standard | Premium | Occasions with just one design |
|---|---|---:|---:|---:|
| Couple | Wedding 15, anniversary 4, bridal shower 2 | 7 | 14 | 0 of 3 |
| Celebrant | Birthday 6, graduation 2, retirement 1 | 6 | 3 | 1 of 3 |
| Family arrival | Baby shower 3, gender reveal 1 | 3 | 1 | 1 of 2 |
| Organisation | Corporate 3, product launch 2, conference 1, trade show 1, sales kickoff 1, workshop 1, networking 1, team building 1, investor meeting 1, gala 1, client VIP 1, employee appreciation 1 | 8 | 7 | 10 of 12 |
| Community | Reunion 2, shows 1, community event 1 | 2 | 2 | 2 of 3 |

**14 of 23 occasions have a single example.** Because the editor offers the invitation's own occasion, a host in any of those 14 cannot switch to a different design of that occasion. Five only have a Premium example: sales kickoff, investor meeting, gala, client VIP and shows. Treat that as a catalog depth gap, not a reason to change entitlements, reassign prices or widen a host's design permissions. Prioritize these five and the remaining single-example business occasions in the owner's licensed design intake. Check availability before advertising choice in either tier. Eleven examples belong to excluded categories and cannot start a draft.

A local cross-product check exercised 954 combinations: all 53 active examples with profiles both on and off, in-person, hybrid and virtual modes, and three venue clocks (Jakarta, Kathmandu and the second New York 01:30). Each trial passed its schema and cookie round trip, produced a valid draft configuration with the expected mode, and agreed on the guest time and UTC calendar instant. This did **not** create 954 database records, verify sign-up or license the examples.

## Decisions and blockers beyond code

**Release blockers overlap. Do not add these counts.** The [14 priority-one findings](audit-register.md#session-68-unresolved-p1-work-by-release-gate) are AR-24/25 (C), AR-20/22 (D), AR-01/15/16/17/18 (accounts, disclosure, link and gift policy, CSP), AR-27/28/29/30 (operations and recovery), and AR-31 (handoff). Their [related constraints](leak-register.md) include LK-10–13, LK-15–17, LK-22/23, LK-32/33 and LK-41/42. Check project ignore rules and retained history on every transfer. Q-O07 and Q-O29 stay with the owner; no history rewrite. The separate research questions Q-O08–10 and Q-O24(b) do not authorize fresh account activity. Q-O23 and Q-O24(a,c) have working defaults: preserve the active list, navigation and release order unless amended.

**Owner decisions recorded (ADR-O50); staging proof remains separate:** see the [seven F.5 groups](open-questions.md#f5-owner-review--decided-32-of-32-settings-decided-0-pending) and [actual flag matrix](../PROJECT_OVERVIEW.md#launch-flag-matrix-f5). Keep `CARD_RAIL`, `GUEST_LANGUAGE`, and `GUEST_READING` off. Prioritize calendar, per-event replies and restricted event tests first. Prove opaque links for newly issued invitations without breaking previously issued links. Do not equate an absent gift preference or a stored false value with consent. Keep optional automation, processing and money-dependent features unlaunched until their own gates pass. Do not use default values or this report as staging proof. For Q-O22, display only established facts, keep the active clock running, and do not offer extensions or automatic notices.

**Commercial design dependencies:** ADR-O23/31/46/48/49 require owner-supplied final designs, licensed files, independent prior register, rights and visual review, tier decisions and actual pricing. The adapter, studio, reduced previews and checkers are technical preparation. Versioned placement, persisted selections, itemized price snapshots, verified entitlements, restore and publication checks are not a completed commercial flow. Keep optional sales off. Do not enroll samples. See [catalog](../systems/template-catalog.md#dynamic-owner-packages-adr-o49) and [the living design findings](design-system.md#13-gaps-ds--ids-each-with-its-owner).

## Proposed acceptance order for the 30 ADR-O50 settings

This is a test plan, **not** an owner decision table or an environment file. Do not promote any value based on this list. A default-on feature still needs evidence; disabling an access-related switch is not necessarily a safe rollback. The official matrix and per-setting approvals remain separate. `CARD_RAIL` and `GUEST_LANGUAGE` are already decided off.

| Acceptance group | Pending settings | What must hold before recommending rollout |
|---|---|---|
| Preserve audience boundaries | `INVITE_ONLY_EVENTS`, `GUEST_PASSCODE`, `OPAQUE_GUEST_LINKS`, `GUEST_WRITE_LIMITS` | Verify restricted sessions and passcodes across invitation, metadata, downloads and replies. Test issued links separately. Do not switch off invite-only filtering as a generic fallback: this shows restricted sessions to everyone. Check limits with the approved network configuration. |
| Guest usability | `GUEST_CALENDAR`, `GUEST_READING`, `GUEST_SHARE`, `GUEST_MAP` | Check venue time vs calendar instant on actual devices, larger type, reduced motion, general link only and user-initiated maps. |
| Attendance | `RSVP_MAYBE`, `RSVP_PER_EVENT`, `RSVP_QUESTIONS` | Verify seat counts under simultaneous replies, retained responses, restricted sessions and disclosure for custom answers. |
| Creation | `CREATION_WIZARD`, `OCCASION_PROFILES`, `DEFAULT_FAMILY` | Real return from registration, no duplicate, no excluded choice, correct personal and corporate form, no loss after rollback. Use only licensed launch designs. |
| Editing and distribution | `EDITOR_AUTOSAVE`, `VERSION_HISTORY`, `GUEST_IMPORT`, `CARD_EXPORT`, `WISHES_BOOK` | Two-tab conflict, restore with locked artwork, consent and import undo, owner-only PDF/print output. |
| Multi-user operations | `TEAM_ACCESS`, `WORKSPACES`, `GUEST_PASS`, `HOST_LOGS` | Exercise two unrelated clients, owner and staff, including revocation, offline replay and one seating source. Do not advertise business availability while these gates remain pending. |
| Consent and rights | `GUEST_MUSIC`, `SELF_REGISTRATION`, `POST_EVENT_MEMORY`, `INVITATION_DELETION` | Require music rights and gesture playback, registration and photo notices, moderation, retention decision, protected storage and verified purge. |
| Jobs and financial dependencies | `IMAGE_VARIANTS`, `RECEIPTS`, `COUPONS` | Confirm scheduled processing, receipt issuance independent of visibility, and expired reservation release. No change while corresponding gates are held. |

### Acceptance paths that must span screens

- **Private host:** mobile pricing → occasion → theme → enter names and a repeated-hour venue time → reload → sign up → confirm → reopen editor. Expect one owned draft and the same instant, design and spelling. Preview, calendar and guest date must agree. Confirm that an unrelated account cannot see the draft. The session 76 fixture exercise does not replace sign-up.
- **Company:** create a hybrid, multi-session event in a named zone → add programme and speakers → restrict one session → assign staff → import a small synthetic roster → preview each audience. General links show only open sessions. Personal RSVP, host totals, desk list, private exports and post-event moderation must agree. Remove a staff member and verify access ends. No cross-client records.
- **Community:** open registration → approve requests → race the last seat → queue a party → decline or raise the cap → check promotion, no split party and no automatic notification → close registration → confirm read-only behavior at expiry. Repeat with registration disabled before advertising availability.
- **Operator:** keep the candidate identity fixed, exercise the approved exception runbook and recovery, and compare staging guest and organizer results after rollback. Production payment and production deployment are not part of these fixture scenarios.

## Where the plan stops short of international scale

These are gaps in the definition of success, not newly approved scope or a claim that all underlying code is absent. No new vendor, contract, price, infrastructure, translation or data migration was authorized.

| Area | Already covered | Missing decision or acceptance test before making a global claim |
|---|---|---|
| Local time | Named zones in guided creation and settings; explicit instants, DST choices, reports and UTC calendar output. Insights uses the app clock even if PostgreSQL differs. | **Known deployment risk:** local 2026b vs 2026f rules differed on eight of 844 probes. [Session 77](../worklog/2026-12-12-session-77-venue-review.md#clock-preflight) reproduced 36/5,064 monthly disagreements across the same six locations with Chrome 160 and PostgreSQL. Use the read-only clock check, update runtime data and compare browser, app, database and calendar output on the actual stack. Verify long labels, date-line crossings, background schedules and existing links. One invitation zone plus per-event offsets is not a separate zone policy per session. |
| Language and identity | English source, Unicode names, bidi handling and a single creation workflow. The handoff to WhatsApp accepts explicit international prefixes; unqualified local numbers follow Indonesian conventions. | Define launch locales, translations, name and address conventions, right-to-left layout, phone region selection for entry and import, message and PDF font coverage, date/number formats and fallback ownership. ADR-O33 still prohibits a premature language switch. |
| International business | Organisation and Community profiles, teams, branding fields, client workspaces, one-time pricing. | Specify billing regions, taxes and invoices, refund support, allowed settlement markets and support hours. SSO, provisioning, finer roles, approval chains, client audit exports and branded domains need separate product decisions. |
| Scale and reliability | Budgets, local verification, single-host deployment plan, scheduled job design, recovery procedures. | Define largest roster, simultaneous RSVPs, offline scanners, import and report limits, regional latency targets, peak load, recovery time and acceptable data loss. Rehearse with synthetic data before adding capacity. No multi-region availability claim. |
| Compliance and inclusion | Access controls, moderation, reduced motion and privacy options. | Country-specific data handling, minors, export/deletion, accessibility testing with real assistive technology, and retention review. One notice cannot be presumed valid worldwide. |
| Deliberate deferrals | Host-driven sharing, content editing and direct calendar saves. | Campaigns and automated WhatsApp, household relationships, CRM/webhooks, kiosks, ticketing, donations, embeds, appointment scheduling, sponsor blocks and catalog logo overlays are not launch commitments. Assistant-led design/revision and follow-up agents remain proposals; revision accounting and messaging approval are unresolved. |

## Keeping this map honest

The documentation check `scripts/check-build-coverage.mjs` compares step IDs, current holds, headline arithmetic, journey numbers, competitor decisions, pending settings and design IDs to the maintained files. It also pins the reviewed local exits by ID so two wrong states cannot cancel each other out. Keep the three checked tables contiguous and visible with both outer pipes, no empty cells, no raw HTML or fenced blocks. Update the register, exit baseline and [mutation tests](../../tests/build-coverage.test.ts) together when a hold changes or a step closes. `scripts/check-docs-links.mjs` verifies relative links and cited paths. Neither script can prove a workflow works, approve a setting or replace the four release jobs.

## Resume order

1. While both holds remain, review [session 77 additions](../worklog/2026-12-12-session-77-venue-review.md) independently: AR-130–132 and the extended historical inventory tests. Engineering can continue DS-02/03 by surface using actual measurements. In parallel, owner and counsel resolve notice wording and retention, provide the first licensed package, and collect explicit matrix answers. No paid vendor setup is needed for that review.
2. Only after separate owner releases of the holds, follow C0–C4 and D's dependency order (M1 → M8 → M2 → M3/M4 → M10/M11 → M5 → M6 → M7 → M9 → M12 → C5), then C6/C7 as their prerequisites permit. Complete F.1–8 and F.13–15 using the runbook.
3. Require F.10 before F.11, then F.9 and F.12. Never combine job results across trees or call an off switch, fixture, quote or dry run a launch.
