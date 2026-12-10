<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-10 — Session 35: the owner's three answers built (AR-74's pages, the theme switch by occasion, the unread copy)
> WHAT: Worksheet of the thirty-fifth session's first turn. The owner answered three open points and each is built: AR-74 (the engineer's choice: one helper and one walking test, so no page that answers not found on a flag names a title), Q-O27 (ADR-O37: the editor's theme switch offers the themes of the invitation's own occasion) and AR-70 (the homepage copy no page reads is removed). The jobs of the merged tree ran first.
> STATUS: HANDED OFF after the first turn. AR-74 and AR-70 are closed, Q-O27 is answered and built. Step E.3's forms are next and not started. The live state is `docs/build/progress.md` §2; its "Left to do" is where the next turn starts.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/phases.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, docs/build/decisions.md, docs/build/open-questions.md, docs/build/audit-register.md, docs/build/contracts.md, AGENTS.md
> GREP: worklog, session 35, AR-74, metadataBehindFlag, generateMetadata, not found, flag, Q-O27, ADR-O37, theme switch, themeSwitchOptions, occasion, loadInvitationOccasion, AR-70, marketing-copy, plan sheets, D-122
> UPDATED: 2026-12-10

## Session goal
The owner's instruction: read the brief and the last session's logs in full, verify, and continue where the last agent stopped; redo nothing that is finished and verified; no bundle and no artifact, everything in the repository in its place. The owner's three answers:
- **AR-70:** discard it; that copy is an old version and no longer in use.
- **Q-O27:** show the themes of the specific occasion; a host who wants other themes goes to their categories. The designs are mocks, so build the system so the real themes fit in without a change.
- **AR-74:** the engineer decides the approach; the mock designs are replaced later.

## Start state (09:13 UTC)
- A stock scaffold with no repository (handoff §8, case 3), on a machine booted at 09:13 UTC.
- `develop` restored from the remote at `857c9e7099f5ed05a128bc00e37be2139baf3931`, the owner's merge of the thirty-fourth session. Its tree `adc1964772d5f1393ad0002a59b2f6de7fe4fe21` is the tree that session's third turn ended at, so nothing of it is missing. `git rev-parse --abbrev-ref HEAD`: `develop`; `git status --short`: empty after the scaffold's ten leftover files were removed.
- Tooling in about two minutes: the dependencies (15 s), PostgreSQL 16 on port 5433, the pinned Rust 1.100.1 installed directly, Chrome with its system libraries. The browser's library install failed once while the PostgreSQL install held the package manager, and passed when run again alone.

## Progress log
- [x] The brief and the three turns of the thirty-fourth session's logs read in full; `progress.md` §2 and §5 read.
- [x] Jobs `rust` in both halves and `database` on one export of the merged tree `adc1964`: all pass.
- [x] **AR-74, the other seventeen pages** (commit `b288df9`, tree `68e7a62`).
- [x] **ADR-O37, the theme switch by occasion** (commit `632faa5`, tree `71ca218`).
- [x] **AR-70, the unread copy removed** (commit `43f19a1`, tree `61dd1b8`).
- [x] The closed addresses read with `curl`, and the theme picker read in a rendered browser.
- [x] Jobs on tree `61dd1b8`, the turn's last code: `app` PASS (348 s, 09:23:25 to 09:29:13 UTC, 8 of 8 steps, the unit suite 1298 of 1298 on both clocks, the production build free of warnings, the leak sweep clean); `database` PASS (34 s, 15 of 15 steps); `rust`, second half, PASS (72 s, 18 of 18 steps).
- [x] After the jobs, on the preview's server started again (it answers since 09:29:35 UTC): five signed-in closed pages show the dashboard's not-found screen under the site's default title, and a stored anniversary's editor lists its four anniversary themes.
- [x] The handoff's top names the newest state: its status line, the first bullet of its start state, and item 0 of its first steps.
- [ ] Not done: step E.3's forms per profile; E.4; the voice of the marketing registry (B.17); job `product-gates`.

## AR-74: what was built
- **The cause, as the last session found it:** a route's metadata is sent with its not-found page. A page that answers not found while its flag is off still sent the title it exports.
- **One helper:** `metadataBehindFlag(flag, metadata)` in `lib/flag-metadata.ts` answers nothing while the flag is off.
- **Thirteen pages exported fixed metadata,** which cannot ask a flag. Each names its title in `generateMetadata` now, through the helper, with the flag its own page asks. They were rewritten by one command of one rule that refuses a file without exactly one fixed export; three of the thirteen diffs were read line by line. Two pages had a `generateMetadata` already (one receipt, the workspace) and use the helper too.
- **Two more pages answer not found on a flag and name no title of their own** (the guest import, the memories): nothing to guard.
- **One test that walks every page:** `tests/ar74-closed-pages-carry-no-title.test.ts`. A page that answers not found on a flag exports no fixed metadata, and a title it names sits behind the same flag. A page added later is held by it.

## ADR-O37: what was built
- **The rule is one place,** `themeSwitchOptions` in `lib/invitation/theme-switch.ts`: given the invitation's occasion id, the list is that occasion's themes. The id is the registry's (`lib/occasions/registry.ts`), which a theme's category names too. A theme the owner adds to a category reaches that occasion's invitations with no change to the rule: that is the part built for the real designs.
- **Where the id comes from:** `loadInvitationOccasion` (`lib/invitation/content.ts`) reads the stored occasion id (step E.2) and, for a row from before that step, its template's category; the editor's page reads the pair with `occasionOfInvitation`. This is the first reader of the column.
- **What stays as it was:** an invitation with no occasion, or with an excluded or unknown one, keeps the list of its form. The theme in use stays offered, at the front. The writers judge a switch as before and refuse nothing new.
- **Where the other themes are:** the picker says so in one sentence with a link to the theme list, and says that picking a theme there starts a new invitation, which is what that page does.
- **What a host sees today, on the mocks:** a graduation is offered two themes, an anniversary four, a conference one. Twelve of the occasions on the corporate form have one mock theme each, so their picker shows that theme and the link until the owner's designs arrive.

## AR-70: what was removed
- `app/marketing-copy.ts` keeps the six texts and two prices the pricing page's plan sheets read, and the claims map keeps the three lists they show. The hero slides, the features, the guest points, the roadmap, the call to action, the footer and the phone mock are gone.
- Two tests follow: the claims test no longer has a roadmap branch, and the trust test no longer reads the badge.

## Decisions made in this turn (D-122)
1. **AR-70 is read as "remove it".** The owner's sentence can also mean "drop the question"; either way the copy is not in use, and removing it ends two tests keeping unread text honest. One commit brings it back.
2. **The switch narrows for an active occasion only.** A stored invitation of an excluded category keeps what it was offered before (ADR-O24: it keeps working).
3. **No writer refuses a switch to another occasion's theme.** The owner's answer is about what is shown. An invitation that already uses another occasion's theme keeps it.
4. **The creation wizard's theme list is unchanged.** It is closed by default and step E.7 rebuilds its order (the occasion before the design); it takes the same rule there.
5. **The link's sentence says what the theme list does today:** picking a theme there starts a new invitation.

## Checks (the register has each row)
| What | On | Result |
|---|---|---|
| Job `rust`, first half, from one export | the merged tree `adc1964` | PASS, 422 s cold (09:14:52 to 09:21:54 UTC), 6 of 6 steps: clippy 89 s, the engine's suite 158 of 158, the contract step ok |
| Job `rust`, second half, same export | `adc1964` | PASS, 54 s, 18 of 18 steps; the content step 112 of 112 and the creation step 62 of 62 through both writers |
| Job `database`, same export | `adc1964` | PASS, 26 s (to 09:23:14 UTC) |
| `tsc --noEmit` | the working files of the three commits | exit 0 (09:19:33 UTC) |
| The whole unit suite, in the repository, beside the engine's job | the same files | 1298 of 1298 (09:19:51 to 09:21:48 UTC) |
| Eight closed public addresses with `curl`, on the preview's server | the same files | each answers 404, its first title is the site's default, and its own title occurs 0 times in the response (09:20 UTC) |
| A closed address and the theme picker in a rendered browser | the same files | the tab of `/join/accept` reads the site's default title; a graduation draft's picker lists its two graduation themes and the sentence with the link (09:20 to 09:23 UTC) |
| Job `app`, whole | tree `61dd1b8` | PASS, 348 s, 8 of 8 steps; the unit suite 1298 of 1298 on both clocks; the leak sweep clean |
| Job `database` | tree `61dd1b8` | PASS, 34 s, 15 of 15 steps |
| Job `rust`, second half | tree `61dd1b8` | PASS, 72 s, 18 of 18 steps |
| Five signed-in closed pages; a stored anniversary's picker | the preview's server after the jobs | the dashboard's not-found screen under the site's default title; the four anniversary themes (09:30 UTC) |

## Not proven
- All eight signed-in pages of AR-74 were opened: six with their flag off (the dashboard's not-found screen under the site's default title) and two whose flags are on by default (the cards and the version history, under their own titles). The two pages that name no title of their own (the guest import, the memories) were not opened.
- The "before" of the seven public pages was read in the source (each exported a fixed title), not measured over HTTP; the wizard's page was measured in the thirty-fourth session.

## Handoff
- **Where to start:** `docs/build/progress.md` §2, then §5's newest line.
- **Next step:** E.3, the editor's forms per profile behind `FLAG_OCCASION_PROFILES`. Its open point is decided (ADR-O37). Its starting notes are in the thirty-fourth session's third-turn block of `progress.md` §2, item 8.
- **Not to be built, on the owner's word:** payment (Phase D, the card rail) and the deployment (Phase C).
- **Nothing is pushed.** The commits are local on `develop`, on top of the remote's `857c9e7`; no bundle and no artifact is made.

---

# Second turn (09:48 UTC to the closing line in `progress.md` §5)

## Start state
- `git rev-parse --abbrev-ref HEAD`: `master`. `git rev-parse HEAD 'HEAD^{tree}'`: `cd18e76`, `45d3c4d`. `git status --short`: nothing.
- The platform replaced `.git` at 09:39:21 UTC (handoff §8, case 2, no bundle). The working files were the first turn's last tree. `develop` was rebuilt as one commit, `3e6b1e5`, on `origin/develop` `857c9e7`.

## The owner's word
- Continue and finish what is not done or not proven.
- AR-70: a remnant of the old design, not used in production. The removal stands.
- The server side: the user's need first; other categories are the user's option; promotional banners will come. Recorded as D-123.

## What was built (commit `6e4a0b5`, tree `53cfc25`)
- `lib/occasions/editor-wording.ts` and its test: the editor's section names per niche profile, behind `FLAG_OCCASION_PROFILES` (step E.3, first slice; AR-38 in part).
- `PostEventCard` and `memoryTab` in the editor, and their test: the memory card on every form (AR-48, closed).
- `.gitignore`: the project's file again, from `ccf7851`. The remote's merge `857c9e7` carries the sandbox's template.

## Checks
- `verification-register.md` §2, this turn's section, has each row.

## Not proven
- Five of the six renamed occasions in a rendered browser; the fixture host stores an anniversary only.
- Jobs `database` and `rust` on this tree; the change touches neither.

## Handoff
- **Next step:** E.3, item 7 (a) of `progress.md` §2: the form a new invitation is created with per profile, and where the unstored facts are kept.
- **Nothing is pushed.** No bundle and no artifact is made.

