<!-- SUMMARY (first 7 lines — greppable) -->
# competitor-workflows.md — product workflows traced past the homepage, and what Invitesion adopted
> WHAT: What a passive browser trace shows about competitors' host setup beyond the homepage (catalog, template, create screen, sign-in wall), the coverage matrix by platform, role and flow, the findings adopted into the build sequence, and every gap that still needs evidence.
> STATUS: MAINTAINED. Pass of 2026-12-05: 11 flows traced with REA 6.8.0 as the inspection instrument (3 on our own fixture, 8 on competitors); 9 planned flows not reached in the time available. Guest journey, host follow-up and checkout on competitors were NOT observed: they need an account or a customer's page, and both are out of bounds.
> OWNER: Oracle (research); Architect for the adopted findings
> DEPS: evidence/flow-traces-2026-12-05.json, ../../tools/research/flow-trace.mjs, ../../tools/research/flow-plan.json, reference/competitor-systems-study.md, phases.md
> GREP: REA, workflow, flow trace, evite, rsvpify, partiful, luma, paperless post, punchbowl, viding, satumomen, coverage matrix, sign-in wall, CW-01, CW-02

## 1. Evidence labels
| Label | Meaning |
|---|---|
| **observed** | seen in this pass: a page that answered, a request the page made, a field on the screen |
| **vendor-documented** | the vendor's own public description, carried from `reference/competitor-systems-study.md`; not verified from inside the product |
| **inferred** | derived from an observed pattern; stated with its basis |
| **unverified** | not seen, not documented; never filled in from memory |

What the browser shows is kept apart from assumptions about private services, databases and jobs. A request path tells what the page asked for, not how the server stores it.

## 2. Method and rules
- **Tool:** `tools/research/flow-trace.mjs` drives one loopback browser tab through the controls a visitor would press, listens to the requests the page itself makes, and runs `rea inspect-web-page` on each step (REA 6.8.0, Node 24.22.2, Chrome for Testing 159). The REA smoke test on our own fixture passed first (`verification-register.md` AUD-18).
- **Passive:** no sign-in, no form submitted to a third party, no request replayed or altered. The first sign-in wall ends the flow and is the recorded result.
- **Kept:** method, sanitized path, query parameter names, status, top-level key names of first-party JSON, form field names, counts. **Never kept:** values, bodies, cookies, tokens, identifiers, any path segment that could name a customer or an event; titles of record-specific pages are withheld.
- **Respect:** `robots.txt` before every navigation (unreachable or 5xx/429 means do not fetch); at least 1.5 s between navigations on one origin; one tab at a time; sample, showcase, preview and result pages are never followed because they can be a real customer's event. A challenge page is recorded and left alone.
- **Evidence:** the sanitized summary is `evidence/flow-traces-2026-12-05.json`. Full per-step output stays outside the repository.

## 3. Coverage matrix
`observed (id)` = traced in this pass. `blocked` = the origin answered a challenge. `needs account` = behind sign-in; not attempted. `not traced` = planned, not reached.

| Platform | Host setup | Guest journey | Host and admin follow-up | Payment and activation | Cross-niche behavior |
|---|---|---|---|---|---|
| **Invitesion** (own fixture) | observed (F-INV-01): home → catalog; no create control found from the catalog | observed (F-INV-03): invitation address opens, 200 | fixture checks in job `database`, not traced in the browser | observed (F-INV-02): pricing page; checkout needs sign-in | code: `lib/catalog/discovery.ts` |
| **Evite** | observed (F-EVT-01): home → catalog → **create screen without sign-in** | needs a customer's page: out of bounds | needs account | not traced (F-EVT-02) | observed: one create route for every category; assets asked by `category`, `primary_categories`, `template` |
| **RSVPify** | **blocked** (F-RSV-01): 403 challenge at the home page | vendor-documented | vendor-documented | not traced (F-RSV-02); vendor-documented | vendor-documented |
| **Partiful** | observed (F-PTF-01): home → **create screen without sign-in** | needs a customer's page | needs account | inferred: a purchase service is called from the create screen; premium is a field on a design item | unverified |
| **Luma** | observed (F-LMA-01): home → **create screen without sign-in**, sign-in prepared inline | needs a customer's page | needs account | unverified | observed: discovery lists by category with cursor paging |
| **Paperless Post** | observed (F-PPO-01): home → category → design group | needs a customer's page | needs account | not traced (F-PPO-02) | observed: one route family for every category |
| **Punchbowl** | observed (F-PCB-01): home → catalog; no create control matched | needs a customer's page | needs account | unverified | observed: navigation and featured categories served as data |
| **Viding** | observed (F-VID-01): home → design catalog; no create control matched | needs a customer's page | needs account | not traced (F-VID-02) | observed: categories and features served per locale |
| **Satumomen** | **blocked** (F-STM-01): 403 challenge at the home page | — | — | not traced (F-STM-02) | — |
| **Sitemu, Paleo, Wevitation** | not traced (F-SIT-01, F-PAL-01, F-WEV-01) | — | — | not traced | — |
| **Enviory** | not attempted: Q-O09 is open | — | — | — | — |
| Other Tier-A Indonesian platforms (INVI.ID, Katsudoto, Invitato and the rest of the shortlist) | homepage captures only, from the earlier pass | — | — | — | — |

**What REA verified beyond the homepage:** the second and third screens of host setup on six competitors, with the requests each screen made. **What still needs evidence:** every signed-in step (editor save, preview, checkout, publish, share), the guest's reply, the host's roster, check-in, receipts and recovery, on every competitor.

## 4. Observed chains
`actor → screen and action → browser request → result → visible state change → next screen`

| Flow | Chain |
|---|---|
| **F-EVT-01** Evite, host setup | visitor → home, presses "Browse Invitations" → `GET /invites` 200 → catalog "All Invitations" with a search form (`GET /gallery/search`, field `query`); the page fetches `GET /login?next` 200 in the background → presses a catalog card → `GET /invitation/:id/create` **200, no wall** → a text editor is on screen; the page asks `GET /ajax/assets` with `asset_groups`, `category`, `primary_categories`, `template` → 200 JSON → next: sign-in, with a return address (not followed) |
| **F-PTF-01** Partiful, host setup | visitor → home, presses "Create an invite" → `GET /create` **200, no wall** → the screen loads its design data as files: `GET /backgrounds/configs.json` (keys `name`, `themeColors`, `backgroundGradient`, `animationStyle`, `darkMode`), `/animations/configs.json`, `/accessories/configs.json` (keys `name`, `displayName`, `isPremium`), and `GET /api/geo`; a purchase service's API host is called → next: sign-in at save (not followed) |
| **F-LMA-01** Luma, host setup | visitor → home (lists come from `GET /discover/category/:slug` with `pagination_limit` → keys `entries`, `has_more`, `next_cursor`), presses "Create Your First Event" → `GET /create` **200, no wall** → an e-mail field is on screen; the page prepares sign-in inline: `GET /google/:slug` (`client_type`, `redirect_uri`) → keys `url`, `state`; `POST /auth/passkey/:id` → key `options_json` → next: identify, then save (not followed) |
| **F-PPO-01** Paperless Post, host setup | visitor → home (data through `POST /flyer/api/graphql`; `GET /api/v1/experiments` → keys `feature_slug`, `user_type`, `percentage`, `variants`) → presses a category → `GET /cards/category/:slug` 200, colour filters on screen → presses "Make your own" → `GET /cards/group/:slug` 200 → next: a design, then sign-in (not followed) |
| **F-PCB-01** Punchbowl, host setup | visitor → home; navigation and catalog come as data: `GET /api/next/navigation/main` → keys `id`, `name`, `kind`, `top_links`, `items`; featured categories; search suggestions keyed by `category_id` and `path`; an assignment service returns `assignments`, `feature_flags` → catalog page 200 → no create control matched the plan |
| **F-VID-01** Viding, host setup | visitor → home; `GET /session-auth-check` → keys `status`, `redirect_url`; `GET /api/:locale/categories` and `/api/:locale/features` with `locale` → presses "Template" → design catalog 200 with a search field → no create control matched the plan |
| **F-RSV-01**, **F-STM-01** | visitor → home → document **403**, a challenge page → stopped; nothing further requested |
| **F-INV-01** Invitesion fixture, host setup | visitor → home 200; a quick-start form (`GET /sign-up`, fields `name`, `event`) → presses "Templates" → `/templates` 200 → **no control whose label or address says create, buat or mulai was found** |
| **F-INV-02**, **F-INV-03** Invitesion fixture | visitor → `/pricing` 200, no create control found · guest → `/i/:slug` 200. No third-party host on any of the three own flows |

## 5. Findings adopted into the build
| Id | Observation (label) | Invitesion decision | Workflow · domain · source of truth | Contract and state | Consumers · depends on | Acceptance test | Why it fits |
|---|---|---|---|---|---|---|---|
| **CW-01** | Categories are served as one data model that feeds navigation, catalog, search and the create screen: Punchbowl's navigation and featured-category answers, Viding's per-locale categories and features, Evite's asset request by category and template (**observed**) | Build the occasion registry first (step **B.1**), and derive every list from it | Discovery · catalog · `lib/occasions/registry.ts` (new) | fields `id`, `group`, `discoverable`, `profile`, `labels`, `defaults`, `pages`; an occasion is discoverable or hidden, nothing in between | catalog, event-type pages, sitemap, wizard, theme switcher · none | the registry test of B.1; the sitemap test of B.5 | Invitesion's leaks come from four lists disagreeing; one list removes the gap they leak through |
| **CW-02** | The create screen opens before sign-in on Evite, Partiful and Luma; identity is asked when there is something to save, with the return address or the sign-in already prepared (**observed**). On our fixture no create control was found from the catalog or pricing (**observed**); the code has a pre-sign-in trial at `/buat` behind `CREATION_WIZARD` (code) | Make the wizard reachable from home, catalog and pricing before sign-in (step **E.7**); the launch value of `CREATION_WIZARD` is set in the flag matrix (F.5) | Host setup · content and creation · the trial state until sign-up, then the draft row | `anonymous trial → signed-up draft → published`; no row is written before sign-in; the draft is created once through the creation writer (`POST /v1/invitations` after C4) | catalog cards, pricing, the dashboard · B.1 (occasion first), C4 | fixture: from `/templates` reach the first wizard step with no account; after sign-up the draft holds the chosen design and the typed fields; a test pins that a trial writes no row | The step that loses a host is the wall before they have seen their own invitation. PROPOSED: the owner decides the flag |
| **CW-03** | Premium is a field on the design item (Partiful `isPremium`), and a purchase service is called only from the create screen (**observed**); the checkout itself was not reached on any competitor (**unverified**) | Keep the tier as data on the template and the refusal `403 THEME_NOT_ENTITLED`; checkout only for a signed-in owner; a return from the hosted payment page marks nothing paid (step **M3**) | Payment and activation · settlement · the order row | `draft → order pending → paid → published`; settlement only after server-side verification | checkout page, administrator orders, receipts · M1, M2, Q-O14 | sandbox: abandon the hosted page and return → the order is still pending | Matches what exists; nothing about a competitor's checkout is assumed |
| **CW-04** | How a guest's reply shows up on the host's screens (**unverified** by observation; **vendor-documented** in the systems study: every module reads one record of each guest's state) | Keep the guest-state model as proposed (D-082, step **C6**) and prove it on our own fixture, where we can follow one reply across screens | Guest journey → host follow-up · roster · one state per guest and event | `invited → delivered → opened → answered → reminded → arrived → thanked`, each written once with an event row | roster, insights, desk check-in, reminders · C3 | fixture: one reply reads the same on the roster, the insights page and the desk without a refresh mismatch | The decision rests on documentation plus our own duplicate screens, and says so |
| **CW-05** | Capacity and waiting lists for open events (**vendor-documented**; not observed in this pass) | Step **E.4** stays: a limit per event, refuse or queue by the host's choice | Guest journey · replies · the reply writer | `answered` or `queued`; the host promotes | community and organisation profiles · E.1 | shared vectors in both suites | Needed by the business and community niches the owner wants served |
| **CW-06** | Per-visitor experiments and flags are fetched by the browser on Paperless Post and Punchbowl (**observed**) | Do not copy: Invitesion's 30 flags stay server-side settings, with one launch matrix (step **F.5**) | Release · configuration · `lib/flags.ts` | a flag is on or off for everyone | every flagged feature · none | a test pins production defaults to the matrix | No experiment service to run, and no flag state shipped to a browser |

## 6. Gaps and the next trace
1. **Signed-in steps on every competitor** (editor save, preview, checkout, publishing, sharing, roster, check-in, receipt, recovery): unverified. They need an authorized test account, which the owner would have to provide per platform. Until then use vendor documentation and label it.
2. **RSVPify and Satumomen** answer a challenge at the home page. Do not work around it. RSVPify's flows stay vendor-documented.
3. **Not reached in this pass:** F-SIT-01, F-PAL-01, F-WEV-01 (host setup) and the six pricing flows. Run them with the command below.
4. **Our own gap to check first (CW-02):** which control starts creation from `/templates` and `/pricing`, and whether it reaches `/buat` or sign-up.
5. **A full own-fixture chain** (guest replies → roster → check-in) through the browser is the cheapest way to prove CW-04; it needs fixture-role steps added to the plan.

```bash
bash invitation-research/_tools/ops/bootstrap-sandbox.sh tools    # Node 24.22.2, REA 6.8.0, Chrome for Testing (moves to tools/research in step A.6)
bash invitation-research/_tools/ops/bootstrap-sandbox.sh chrome   # as a background task
source /vercel/share/work/tools/env.sh
"$REA_NODE" tools/research/flow-trace.mjs --plan tools/research/flow-plan.json --out "$INVITESION_PRIVATE_DIR/flows" \
  --only F-SIT-01,F-PAL-01,F-WEV-01,F-EVT-02,F-RSV-02,F-PPO-02,F-VID-02,F-STM-02,F-SIT-02
```
