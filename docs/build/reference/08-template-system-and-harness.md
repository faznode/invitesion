<!-- SUMMARY (first 7 lines — greppable) -->
# 08-template-system-and-harness.md — the niche model (one occasion registry, profiles) and the template contract
> WHAT: How Invitesion serves many niches with one engine: the occasion registry everything is derived from, the profiles that replace today's six internal event types, the modules each profile uses, the content-versus-design contract the owner's separate theme work builds on, and where each niche stands today.
> STATUS: v2, 2026-12-05. §2 to §4 are the target (D-080, PROPOSED; built in Phase B and Phase E of `06-backlog.md`). §5 and §6 describe contracts that exist in code today. §7 is counted from `lib/invitation/templates.ts` on 2026-12-05. The harness's budgets, gates and commands are unchanged from version 1 (`invitation-research/09-masterplan/_archive/v1-2026-12-04/08-template-system-and-harness.md` §2 to §7), which stays the reference for their detail.
> OWNER: Architect role; the owner for the final themes and the frontend design (ADR-O16)
> DEPS: 03-market-and-competitors.md, 06-backlog.md, ../decisions.md, ../leak-register.md, competitor-systems-study.md, ../../../lib/catalog/discovery.ts, ../../../lib/invitation/template-event-types.ts, ../../../lib/invitation/templates.ts, ../../../app/marketing-registry.ts, ../../../tools/template-harness/
> GREP: niche, occasion, registry, profile, event type, category, group, discoverable, active, excluded, hidden (the word until 2026-12-05), template contract, design lock, manifest, family, harness, theme switch, catalog depth
> UPDATED: 2026-12-09 (§5: ADR-O31 and the `customization` gate; before it, 2026-12-05)
> CARRIED 2026-12-05 from `invitation-research/09-masterplan/08-template-system-and-harness.md`, which is frozen. **This copy is the maintained one.** A path that starts with `invitation-research/` points into the research archive; the owner may remove that folder, and such a path is then history, not a dependency.

## 1. The idea in one paragraph
Every competitor that serves many niches does it with **one engine and a taxonomy**, not with one product per niche (`03-market-and-competitors.md` §3). A niche is a node in the taxonomy that selects three things: which designs are offered, which fields and sections the invitation has, and which modules are switched on by default. Invitesion already has the engine. What it lacks is a single definition of its niches: today four overlapping lists describe them, and the gaps between those lists are where the leaks are (LK-02, LK-03, LK-30).

## 2. One occasion registry (D-080)
**Today, four lists:**
| List | Where | Size | Used by |
|---|---|---|---|
| Catalog categories | `lib/invitation/templates.ts` | 27 | templates, catalog filters |
| Internal event types | `lib/invitation/template-event-types.ts` | 6 (`wedding`, `birthday`, `aqiqah`, `tasyakuran`, `khitanan`, `corporate`) | the creation pipeline, the editor's forms, publish rules, the theme switcher |
| Event-type pages | `app/marketing-registry.ts` | 50 pages; 27 joined to a category by a hand-kept table, 23 audience pages joined to nothing | the event-types index, search metadata |
| Groups | `lib/catalog/discovery.ts`, `lib/catalog/worlds.ts` | 5, plus the RSVP feature page | menus, group pages |

**Target, one list.** A new `lib/occasions/registry.ts` holds one entry per occasion. Nothing else in the product names occasions; every other list is computed from it.
| Field | Meaning | Replaces |
|---|---|---|
| `id` | the stable id. Today's 27 category ids are kept, so stored templates and invitations resolve unchanged | the category list |
| `group` | one of the five groups, or none | the placement tables in the discovery module |
| `status` | `active` or `excluded`, no third value (ADR-O22); `excluded` for the four categories. It replaces the earlier `discoverable` flag | `HIDDEN_CATEGORIES`, renamed `EXCLUDED_CATEGORIES` by step B.11 |
| `profile` | which fields and sections the invitation has (§3) | the category → event-type table |
| `labels` | Indonesian and English names | the label table |
| `defaults` | which modules start on or off (§4) | per-event-type conditions spread through the editor |
| `pages` | the event-type page and any audience pages that describe this occasion | the hand-kept page table |

**Rules the registry enforces at build time:**
1. A page under `/event-types` belongs to exactly one occasion, or the build fails. This closes LK-02: no page can be discoverable merely because nobody listed it.
2. An excluded category (ADR-O22; called "hidden" until 2026-12-05) appears in no menu, list, filter, count, theme option, wizard choice or sitemap. It has no public page: its template and event-type addresses answer not found (step B.12). No invitation can be created for it, by a direct template link or by any other path (step B.11). What keeps working is the guest link of a real invitation that was already published, for its active period (ADR-O24); stored records are never deleted or rewritten. Until B.11 and B.12 land, the code still serves those pages with `noindex` and still accepts the creation (`../audit-register.md` AR-04, AR-39).
3. A showcase piece on a group page declares the occasion it portrays; a piece for an excluded category fails the build (LK-01).
4. The sitemap and `robots.txt` are generated from the registry (LK-06).

## 3. Profiles replace the six internal event types
**The problem today.** The six event types were named after the first niches built, and 27 categories were folded into them. Three of the six (`aqiqah`, `khitanan`, `tasyakuran`) belong to excluded categories, and `tasyakuran` (a thanksgiving gathering) is also the form used by baby showers, gender reveals, graduations, anniversaries and community events. Reunions, retirements, galas and shows use the corporate form. Two results: the theme switcher offers themes of excluded categories to invitations of active ones (LK-03), and several niches ask their hosts the wrong questions (an anniversary gets a single-honouree form; a graduation has no graduate fields).

**Target: five profiles for the discoverable occasions.** A profile says who is honoured, who hosts, and what the page leads with.
| Profile | Occasions (discoverable) | Honoured | Leads with | Today's event type |
|---|---|---|---|---|
| **Couple** | wedding, anniversary, bridal shower | two people; parents and families optional | names, date, ceremony and reception as separate events | `wedding`; anniversary wrongly `tasyakuran` |
| **Celebrant** | birthday, graduation, retirement | one person (age, class or years of service) | the person and the party | `birthday`; graduation `tasyakuran`; retirement `corporate` |
| **Family arrival** | baby shower, gender reveal | the parents and the expected child | the announcement and the gathering | `tasyakuran` |
| **Organisation** | corporate, product launch, conference, tradeshow, sales kickoff, workshop, networking, team building, investor meeting, client and VIP, employee appreciation, gala | an organiser with its mark | the programme, the speakers or hosts, the reply with a head count | `corporate` |
| **Community** | community event, reunion, shows | a committee or a group | the programme and an open reply | `tasyakuran` or `corporate` |

The four excluded categories keep the forms they have today (`aqiqah`, `khitanan`, `tasyakuran`, and the memorial setting in `lib/invitation/occasion.ts`), so every stored invitation renders as before. No new invitation is created for them (step B.11).

**Compatibility.** A new invitation stores its occasion id; its profile comes from the registry. A stored invitation without one gets its occasion from its template's category, as today. The engine accepts the old event-type values wherever they are stored. No stored field is renamed or removed.

## 4. Which modules each profile uses
One engine, the same modules; the profile only decides the defaults. "On" = switched on at creation, "Offered" = available in the editor and off at creation, "—" = not offered for this profile.
| Module | Couple | Celebrant | Family arrival | Organisation | Community |
|---|---|---|---|---|---|
| Cover with the guest's name, music | On | On | On | Offered | Offered |
| Countdown and add-to-calendar | On | On | On | On | On |
| Reply with party size | On | On | On | On | On |
| A reply per event, invite-only events | On | Offered | Offered | Offered (sessions) | Offered |
| Custom questions (meal, size, session) | Offered | Offered | Offered | On | Offered |
| Wishes | On | On | On | Offered | Offered |
| Gift details and the host's QRIS image | On | Offered | On | — | — |
| Story, gallery, person photos | On | On | On | Offered (gallery) | Offered (gallery) |
| Programme, organiser mark, dress code | Offered | Offered | — | On | On |
| Self-registration link | — | — | — | Offered | On |
| Guest pass, desk scanner, greeting | Offered | Offered | — | On | On |
| Seating, souvenir and gift logs | Offered | — | — | Offered | — |
| Co-host and usher roles | Offered | Offered | Offered | On | On |

Every module in this table exists in code today (`05-feature-matrix-and-gaps.md` §2 gives each one's state). Since step E.1 (2026-12-10) this table and the one of §3 are data, in `lib/occasions/profiles.ts`; `tests/e1-niche-profiles.test.ts` reads both tables from this page, so a change here fails until the data follows. The editor does not read the data yet: until step E.3 its conditions are still comparisons against event-type names.

## 5. The template contract: content is editable, design is locked (ADR-O16)
| Part | What it is | Where |
|---|---|---|
| Content | words, names, dates, events, photos, answers a host may edit | the configuration schema `lib/invitation/detail-config.ts`; what a guest page renders, `lib/invitation/content-contract.ts` |
| Design | layout, palette, fonts, motion, art. Owned by the template, never by the invitation (ADR-O01) | the template registry; the locked paths in `lib/invitation/design-lock.ts` |
| The lock | a save that changes a locked path is refused (422 `DESIGN_LOCKED`); restoring an old version brings back words, dates and photos and keeps the stored design; publishing writes no configuration | today in one route; it moves into the shared write path (LK-20) |
| Switching theme | free inside the paid tier; the target theme brings its own palette; content is kept; a Premium theme below the entitlement is refused (403 `THEME_NOT_ENTITLED`) (D-054, D-042) | `lib/invitation/theme-switch.ts`. After LK-03: only discoverable themes of the invitation's own profile, plus the theme it already has |
| Layouts | four design families chosen per invitation, and the legacy layout, frozen for invitations that already use it (D-041) | `lib/invitation/families.ts`, `lib/invitation/family-manifest.ts` |
| Manifests | one validated manifest per catalog template and per family | `lib/invitation/catalog-manifest.ts`; `pnpm harness catalog` (64) and `pnpm harness families` (4) |
| Every content field is the host's (ADR-O31, 2026-12-09) | a design is fully customizable in its content, every text and every image, and fixed in its design. Every field a guest page shows has an input on a host screen; a design's preset is sample content plus the design's own values | `lib/invitation/customization.ts`; held by `tests/customization-contract.test.ts` |
| Gates | manifest schema, declared assets with licences, byte budgets, rendered contrast, cover fold, no religious text in a manifest; since 2026-12-09 `customization`: every slot a design declares is a content field its host can change, and no slot shares a name with one of the design's own assets | `tools/template-harness/`, the slot map in `tools/template-harness/slot-content.ts`; samples in `templates/_harness-samples/` |
| Originality | structure and measurements may be learned from competitors; no competitor markup, styles, images, fonts, audio or copy enters the repository | `AGENTS.md` |

## 6. What the owner's separate frontend and theme work can rely on
These contracts are frozen for that work. A change to any of them needs a version note in this chapter first.
1. The configuration schema and the content contract (§5).
2. The locked design paths and the three refusals: 422 `DESIGN_LOCKED`, 409 with the current version on a stale save, 403 `THEME_NOT_ENTITLED`.
3. The template manifest schema and the harness gates.
4. The occasion registry's fields (§2), once Phase B has built it. Until then: `lib/catalog/discovery.ts`.
5. The profile table (§3) and the module table (§4): a theme may style a module, it may not add a module of its own.

## 7. Where each niche stands (counted 2026-12-05)
64 templates; 53 in the 23 active categories; 11 in the 4 excluded categories. Every one is a mock (ADR-O23).
| Group | Occasion | Themes | Profile today → target | Depth gap |
|---|---|---|---|---|
| Weddings | wedding | 15 | wedding → Couple | none in the form; the deepest catalog |
| | anniversary | 4 | tasyakuran → Couple | wrong form today |
| | bridal shower | 2 | wedding → Couple | thin catalog |
| Birthdays | birthday | 6 | birthday → Celebrant | none in the form |
| Family & private | baby shower | 3 | tasyakuran → Family arrival | thanksgiving form today |
| | gender reveal | 1 | tasyakuran → Family arrival | one theme |
| | graduation | 2 | tasyakuran → Celebrant | no graduate fields |
| Business & organisations | corporate | 3 | corporate → Organisation | — |
| | product launch | 2 | corporate → Organisation | thin catalog |
| | conference, tradeshow, sales kickoff, workshop, networking, team building, investor meeting, client and VIP, employee appreciation | 1 each | corporate → Organisation | one theme each |
| | retirement | 1 | corporate → Celebrant | corporate form today |
| Community & entertainment | reunion | 2 | corporate → Community | corporate form today |
| | gala, shows, community event | 1 each | corporate or tasyakuran → Organisation or Community | one theme each |
| Excluded (ADR-O22, ADR-O15) | aqiqah-khitanan 3, syukuran 3, holiday-gathering 4, tahlilan 1 | 11 | unchanged | not built further |

**Reading:** breadth exists (23 discoverable occasions), depth does not: 14 occasions have exactly one theme, and seven use a form made for another occasion. The profile work (Phase B and Phase E) fixes the forms in the backend. The theme counts are the owner's separate work; the registry tells that work which occasions are thinnest.

## 8. Harness, in brief
`pnpm harness <command>` validates manifests and runs the gates; the release check `product-gates` runs the byte budgets, design acceptance, cover fold and rendered contrast on the product's guest pages. Budgets, their provenance, the gate list and the dogfood samples are unchanged and are specified in `invitation-research/09-masterplan/_archive/v1-2026-12-04/08-template-system-and-harness.md` §2 to §7. That job was last recorded green at session 56 and has not been run on the current tree (Phase A).
