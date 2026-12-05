<!-- SUMMARY (first 7 lines — greppable) -->
# 11-pricing-growth-roadmap.md — prices, what the reference set teaches about charging, growth levers, the roadmap by phase, measures, risks
> WHAT: The pricing stance and what may be tested after launch; the growth levers grounded in evidence; the roadmap as six phases with exit criteria (detail in `06-backlog.md`); the measures to watch once analytics exist; the risks.
> STATUS: v2, 2026-12-05. Prices are read from `lib/pricing.ts`. The roadmap has no dates: no team size or calendar was given, and none is invented (ADR-O06). The 90-day sprint plan of version 1 is history (`invitation-research/09-masterplan/_archive/v1-2026-12-04/11-pricing-growth-roadmap.md` §4).
> OWNER: Research agent
> DEPS: 06-backlog.md, 03-market-and-competitors.md, ../decisions.md, invitation-research/06-gap-analysis/pricing-packaging.md, invitation-research/07-ideation/{README.md,top-10.md}, competitor-systems-study.md, ../../../lib/pricing.ts
> GREP: pricing, packaging, price, experiment, growth, seo, partners, roadmap, phase, exit, kpi, measures, risk
> UPDATED: 2026-12-05
> CARRIED 2026-12-05 from `invitation-research/09-masterplan/11-pricing-growth-roadmap.md`, which is frozen. **This copy is the maintained one.** A path that starts with `invitation-research/` points into the research archive; the owner may remove that folder, and such a path is then history, not a dependency.

## 1. Pricing stance
| | |
|---|---|
| Prices | Rp 149,000 (Standard) and Rp 299,000 (Premium), once per invitation, 12 months active (`../../../lib/pricing.ts`, ADR-O02) |
| Free | drafting and preview; nothing is published without a paid order |
| After publishing | unlimited edits; theme switching inside the paid tier |
| Other currencies | USD prices exist in code (19 and 39). At launch every checkout stays in rupiah, because the only live rail is QRIS (LK-21; the owner's Q-O13) |
| Never | permanent strikethrough anchors, public coupons as the real price, revision caps, an expiry counted from purchase, advertising on an invitation, a coin currency |

## 2. What the reference set teaches about charging
(`competitor-systems-study.md` §6; prices as read on 2026-12-05.)
| Observation | Consequence for us |
|---|---|
| The Indonesian norm is one payment per invitation; the entry is Rp 39k–100k, ours is Rp 149k | our entry is above the mass band; the answer is either value (speed, privacy, reply depth, day-of tools) or an entry tier. Testing an entry tier is B-040, after launch |
| Where payment sits differs: before making (Sitemu, INVI.ID), at sharing (Indoinvite), after a published trial of five days (Enviory) | ours is at publishing. A published trial is the one variant worth testing, and only with write limits in place (they are) |
| Internationally the entry is free, paid by advertising (Evite, Punchbowl) or by a share of ticket sales (Luma, RSVPify) | not followed: advertising costs speed and trust; ticketing needs a licence review |
| In Indonesia the high prices are services on the day (IDR 1M–6.25M) | the day-of modules exist behind flags; a service offer is a business decision for the owner, not software |
| Packs and partner programmes are common (Wevitation, INVI.ID, Satu Momen, Katsudoto) | the workspace and its credit ledger exist (D-067); selling credits needs the automated payment and published partner prices |

**Rule for any price experiment:** one at a time, behind a flag, measured by publish conversion and refund rate, and never both an entry tier and a trial at once.

## 3. Growth levers grounded in evidence
| Lever | Evidence | State |
|---|---|---|
| WhatsApp is the channel | every Indonesian vendor shares by WhatsApp | the preview card, the editable per-guest message, the share image and follow-up lists are built |
| Speed and accessibility as the promise | the November lab comparison | held by the harness budgets; a public statement needs field data first |
| Occasion pages that are true | RSVPify has an engine behind 39 pages; ours copied 23 titles (LK-31) | Phase B and E: a page exists only where a profile backs it |
| Try before signing up | Enviory's name-first preview | the wizard is built (flag off until acceptance) |
| Things the guest takes away | Wevitation's pass and story asset | the pass, the story image and printable cards are built |
| Trust | three vendors show real customers' events | fictional samples only; privacy controls; a claims map that ties each marketing claim to a shipped capability (D-062) |
| Partners | reseller packs at four vendors | after launch |

## 4. The roadmap: six phases
Each phase starts when the one before meets its exit, except where `06-backlog.md` says two can run side by side. Detail, code areas, commands and rollback for every step are there.
| Phase | Name | What it delivers | Exit |
|---|---|---|---|
| **A** | Baseline | the same green result everywhere: the unit suite (done), the pinned package manager, the workspace check, the Rust suite and the product gates on the current tree | all five release-check jobs exit 0 on one recorded tree |
| **B** | Category enforcement, leaks and the occasion registry | one registry of occasions; excluded categories out of every surface including creation, their own pages, the editor and showcase pieces; `robots.txt` and a sitemap; the design lock in the shared write path; production refuses to start without storage; checkout stays in rupiah | the leak sweep reports 0 in every class, as a release check; each row of `../leak-register.md` marked Phase B has its acceptance |
| **C** | Engine cutover | the engine and the jobs runner deployed privately; views, replies and wishes, the roster, then content, written by the engine in production; guest facts append their events | production refuses the TypeScript writer for each moved domain; a paid test order has its receipt |
| **D** | Mayar QRIS | order to verified settlement to receipt, written once in the engine; expiry sweep; reconciliation; the administrator's view | every sandbox scenario of chapter 10 §4 passes and is recorded |
| **E** | Niche profiles | five profiles replace six event types; each occasion asks its own questions and starts with its own modules; capacity and a waiting list for open events; audience pages only where a profile backs them | every discoverable occasion creates an invitation with its profile's form; the module table of chapter 08 §4 is data |
| **F** | Trust, acceptance, launch | the guest notice and processor disclosure; opaque links decided; the content-security policy enforced; signed-in flows accepted with a real identity provider; the flag matrix; the runbook; one real payment; go or no-go | the checklist of `06-backlog.md` Phase F is complete and the owner says go |

**The shortest safe path to launch** is A → B → C → D → F, with E's capacity item beside D. Phase E's form work can follow launch for occasions whose current form is merely generic, but not for the occasions that today use an excluded category's form (`08-template-system-and-harness.md` §3): those are fixed before their pages are promoted.

## 5. After launch (ordered)
1. Re-curate the feature matrix's own column against accepted behaviour.
2. The remaining profile depth and theme depth per occasion (the themes are the owner's separate work).
3. A price experiment (B-040).
4. An official messaging channel and automatic, state-aware reminders (Q-O18).
5. Reseller credits and published partner prices.
6. Custom domains.
7. Polls, sign-up lists, automatic seating.

## 6. Measures (defined now, measured once analytics exist)
Publish conversion (drafts to published); time from sign-up to first share; share of guests who open; reply rate three days before the event; wishes per invitation; check-in rate where the desk is used; refund rate; support requests per 100 invitations; guest-page largest paint and weight in the field at the 75th percentile; engine p95 and error rate per endpoint; reconciliation differences per day.

## 7. Risks
| Risk | Mitigation |
|---|---|
| The engine cutover delays launch | each domain has parity vectors and a flag; the order starts with the lowest risk; the owner can stop after any step (Q-O17) |
| Mayar behaves differently from its documentation | every unknown is PENDING and answered in the sandbox before production; manual confirmation is the rollback |
| New guest features erode the speed lead | harness budgets gate every template and the product pages |
| Excluded categories resurface | the sweep as a release check; the registry's build-time rules |
| The hosting sandbox replaces ignore rules or loses history | the commit guard before every push; a bundle and a patch every session (LK-41, LK-42) |
| Owner decisions stall the sequence | each open question names the phase it blocks and a recommended default (`../open-questions.md`) |
| Legal texts are late | the affected features stay behind their flags; launch does not need them except the guest notice and processor disclosure (LK-12, LK-17) |
| Production differs from the sandbox | Phase F runs every signed-in flow on staging with real accounts before launch |
