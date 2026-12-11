<!-- SUMMARY (first 7 lines — greppable) -->
# 13-appendix.md — the plan's vocabulary, id families, where everything is, and the commands that reproduce the checks
> WHAT: One page to look things up: the fixed meaning of each word the plan uses, which id family resolves where, the index of evidence and records, the commands behind every "ran" claim, and the skills lock.
> STATUS: v2, 2026-12-05. §1's first table fixes names that were used loosely before (duplicates 7 and 10 of `05-feature-matrix-and-gaps.md` §3).
> OWNER: Research agent
> DEPS: invitation-research/_evidence-index.md, invitation-research/_handoff/LATEST.md, invitation-research/_handoff/acceptance-matrix.md, backend-audit-2026-12-04.md, competitor-systems-study.md, ../../../SKILLS-LOCK.md, ../../../skills-lock.json, invitation-research/_tools/safety/check-references.py, invitation-research/_tools/safety/discovery-leak-sweep.ts
> GREP: appendix, glossary, vocabulary, occasion, profile, template, family, palette, fact, engine, id families, index, commands, reproduce, skills lock
> UPDATED: 2026-12-05
> CARRIED 2026-12-05 from `invitation-research/09-masterplan/13-appendix.md`, which is frozen. **This copy is the maintained one.** A path that starts with `invitation-research/` points into the research archive; the owner may remove that folder, and such a path is then history, not a dependency.

## 1. Vocabulary
**Words this plan fixes.** Use them with these meanings only.
| Word | Meaning | Not |
|---|---|---|
| **Occasion** | one kind of event a host can invite to (a wedding, a graduation, a product launch). One entry in the occasion registry | "category", "event type" and "niche" are older names for the same thing |
| **Niche** | the market's word for an occasion or a group of them | not a product, not a code path |
| **Group** | one of the five menu groups an occasion belongs to | — |
| **Excluded category** (until 2026-12-05: "hidden occasion") | one of the four categories the owner excluded (ADR-O22, ADR-O15): `aqiqah-khitanan`, `tahlilan`, `holiday-gathering`, `syukuran`. It has no public page and no invitation can be created for it, also not through a direct template link. The guest link of a real invitation that was already published keeps working for its active period (ADR-O24); stored records are kept | not a "hidden" state: nothing stays reachable but unlisted. Not deleted data, not "banned content" |
| **Profile** | the set of fields and default modules an occasion uses: Couple, Celebrant, Family arrival, Organisation, Community | replaces the six internal event types |
| **Template** (= theme) | one design in the catalog, belonging to one occasion | — |
| **Design family** | one of four layouts a template is drawn in; the legacy layout is frozen | not a template |
| **Palette** | a template's colours | — |
| **Module** | one capability switched on or off per invitation (reply, wishes, gifts, pass, …) | — |
| **Content / design** | what a host edits (words, dates, photos) / what the template owns (layout, palette, fonts, motion). The design is locked | — |
| **Wishes** | messages guests leave. One store. The **wishes book** is a PDF export of it | "guest book" in older text means the same store |
| **Guest fact** | one stored truth about a guest: invited, delivered, opened, answered, wished, reminded, arrived, thanked | not a status column per screen |
| **Engine** | the Rust service in `services/api` that owns domain rules and writes | — |
| **Writer** | the single implementation that writes a domain's facts in production | — |
| **Phase / step** | a part of the one build sequence (`06-backlog.md`); `B.3` is Phase B, step 3 | not a date |
| **Flag** | a server-side switch in `lib/flags.ts`; "off" is always the earlier behaviour | — |
| **Fixture mode** | the preview: a fictional identity and an in-memory database; impossible in a production build | not a test environment for integrations |
| **Leak** | anything that reaches a place it was decided it should not reach (`../leak-register.md`) | — |

**Evidence words:** OBSERVED, CLAIMED, INFERRED, UNKNOWN for competitors; CODE, FIXTURE, SANDBOX, PRODUCTION for Invitesion (`02-evidence-coverage.md` §1).

**Domain terms**
| Term | Meaning |
|---|---|
| Digital invitation | a web invitation sent as a link, usually one per guest |
| Wedding events | the marriage contract ceremony, the reception and a separate reception hosted by the groom's family |
| Gift delivery and digital envelopes | a physical present delivered to the event or a monetary gift sent electronically |
| QRIS | Indonesia's national QR payment standard |
| Mayar | the payment provider the owner chose for launch QRIS (ADR-O14); a "payment request" is its one-off bill with a hosted page |
| PJP | a payment service provider licensed by Bank Indonesia |
| WIB, WITA, WIT | Western, Central, Eastern Indonesia time (UTC+7, +8, +9) |
| Tier A, Tier B | competitors with a full dossier; competitors with a one-page profile |
| System reference | a competitor read only to understand how its system is organised (Evite, Punchbowl, Luma) |
| Review fixture | fictional invitations that render the same content through every layout, with stress guests |
| DA-01, DA-02 | acceptance not yet run: signed-in flows with a real identity provider; the children's-photo migration in a real environment |

## 2. Id families and where each resolves
| Family | Meaning | Defined in |
|---|---|---|
| `ADR-O…`, `ADR-A…`, `ADR-F1`, `ADR-W1` | decisions of the owner, of the architecture, of research | `../decisions.md` |
| `D-NNN` | working decisions | `invitation-research/_progress.md` |
| `Q-O…`, `Q-D…` | questions for the owner; decisions taken without asking | `../open-questions.md` |
| `B-NNN` | backlog items | `06-backlog.md` |
| `LK-NN` | leaks | `../leak-register.md` |
| `BA-NNN` | the 2026-12-04 backend audit's rows | `backend-audit-2026-12-04.md` |
| `QA-NNN`, `M-NNN`, `F-NNN` | the first audit's defects, modules, features | `invitation-research/01-codebase-audit/` |
| `FM-NNN`, `G-NNN`, `I-NN` | feature-matrix rows, gaps, ideas | `invitation-research/05-feature-matrix/`, `invitation-research/06-gap-analysis/`, `invitation-research/07-ideation/` |
| `E-NNN` | implementation entries | `invitation-research/_handoff/IMPLEMENTATION-LOG.md` |
| `S-`, `H-`, `P-`, `B-<CODE>-NNN`, `V-REA-NNN` | secondary reads, hostile-input checks, product checks, benchmark notes, REA verification | `invitation-research/_evidence-index.md` |
| `C-<CODE>-NNN` | browser captures | `invitation-research/raw/_captures.csv` |
| `RQ-…` | required deliverables of the research phase | `invitation-research/_handoff/acceptance-matrix.md` |
| `A.1` … `F.9`, `C0` … `C7`, `M1` … `M9` | steps of the build sequence | `06-backlog.md` §3 |

The reference checker (`invitation-research/_tools/safety/check-references.py`) fails when an id or a quoted path in a living document does not resolve.

## 3. Where everything is
| What | Where |
|---|---|
| Resume point for a new session | `invitation-research/_handoff/LATEST.md` |
| The build sequence | `06-backlog.md` §3 |
| Leaks | `../leak-register.md`; the sweep `invitation-research/_tools/safety/discovery-leak-sweep.ts`; its last result `invitation-research/raw/invitesion/discovery-leak-sweep-2026-12-05.json` |
| The backend audit: domain traces, the writer map, the register | `backend-audit-2026-12-04.md` |
| How competitors are built as systems | `competitor-systems-study.md` |
| Dossiers (Tier A, 15) | `invitation-research/03-teardowns/{indoinvite,paleo,satumomen,wevitation,viding,enviory,invitato,invi,katsudoto,sitemu,barunson,paperlesspost,rsvpify,joy,partiful}/dossier.md` |
| Tier-B profiles; the flow library | `invitation-research/03-teardowns/tier-b-profiles.md`; `invitation-research/03-teardowns/_flows/` |
| Evidence ids; captures | `invitation-research/_evidence-index.md`; `invitation-research/raw/_captures.csv`; `invitation-research/04-template-benchmarks/captures-summary.csv` |
| Read metadata of the 2026-12-05 pass | `invitation-research/raw/_discovery/profile-reads-2026-12-05.jsonl` |
| Benchmark pack, protocol, exclusions | `invitation-research/04-template-benchmarks/benchmark-pack.md`, `invitation-research/04-template-benchmarks/protocol.md`, `invitation-research/04-template-benchmarks/benchmark-exclusions.csv` |
| Feature matrix, gaps, ideas | `invitation-research/05-feature-matrix/`, `invitation-research/06-gap-analysis/`, `invitation-research/07-ideation/` |
| The first audit of our code | `invitation-research/01-codebase-audit/` |
| Engine plan, spike and its results | `invitation-research/08-backend-rust-plan/README.md`, `invitation-research/08-backend-rust-plan/spike/README.md` |
| The engine | `../../../services/api/` (its `README.md`, `openapi.json`); shared vectors `../../../contracts/vectors/` |
| Template harness; samples; briefs | `../../../tools/template-harness/`; `../../../templates/_harness-samples/`; `../../../templates/_briefs/` |
| Records of each session | `invitation-research/_handoff/sessions/`, `invitation-research/_handoff/IMPLEMENTATION-LOG.md`, `invitation-research/_progress.md` |
| Deferred acceptance | `invitation-research/_handoff/deferred-acceptance.md` |
| Version 1 of this masterplan | `invitation-research/09-masterplan/_archive/v1-2026-12-04/` |
| Privacy rules of the research | `invitation-research/00-setup/privacy-hygiene.md`; REA rules `invitation-research/_rea-playbook.md`, `invitation-research/00-setup/rea-verification.md` |

## 4. Commands behind the claims
```bash
pnpm typecheck && pnpm test                                               # the unit suite
pnpm dev                                                                  # the preview in fixture mode (fictional data)
npx tsx invitation-research/_tools/safety/discovery-leak-sweep.ts --out /tmp/sweep.json   # class A leaks, needs the preview
python3 -B invitation-research/_tools/safety/check-references.py          # ids and paths in the living documents
bash invitation-research/_tools/safety/commit-guard.sh                    # before every commit
python3 -B -m unittest discover -s invitation-research/_tools/discovery -p 'test_*.py'    # the read tools
for job in research app database; do bash scripts/ci/local.sh "$job" || break; done   # three of the five release-check jobs, one per call
for job in rust product-gates; do bash scripts/ci/local.sh "$job" || break; done      # the other two (need the Rust toolchain and a browser)
bash invitation-research/_tools/ops/make-handoff-patch.sh                 # the patch for the owner at the end of a session
```

## 5. Skills lock
`../../../SKILLS-LOCK.md` and `../../../skills-lock.json` pin the vetted third-party skills (vetting: `invitation-research/00-setup/skill-vetting-report.md`). The project's own skills carry the `invitesion-` prefix. Precedence: `AGENTS.md`, then the project's own skills, then third-party skills.
