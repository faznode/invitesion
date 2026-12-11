<!-- SUMMARY (first 7 lines — greppable) -->
# 01-executive-summary.md — masterplan v2
> WHAT: The whole plan for a reader with ten minutes: the position, what the research found, what is confusing today and its fix, the six phases, the leaks, and what waits for the owner.
> STATUS: Historical v2, 2026-12-05. A summary of chapters 02 to 14; where it differs from a chapter, the chapter is right. Evidence is code and fixture runs only.
> OWNER: The product owner; the architect role maintains it
> DEPS: 00-README.md, 03-market-and-competitors.md, 04-current-state.md, 05-feature-matrix-and-gaps.md, 06-backlog.md, 08-template-system-and-harness.md, 09-backend-and-frontend-architecture.md, ../leak-register.md, ../open-questions.md
> GREP: executive summary, position, phases, leaks, owner decisions
> UPDATED: 2026-12-11 (B.17: retain one English source for the two equivalent summaries; the numbers and recommendations below are those of 2026-12-05)
> CARRIED 2026-12-05 from `invitation-research/09-masterplan/01-executive-summary.md`, which is frozen. **This copy is the maintained one.** A path that starts with `invitation-research/` points into the research archive; the owner may remove that folder, and such a path is then history, not a dependency.

## English

For current status and subsequent decisions, see `../progress.md` and `../decisions.md`. The questions below reflect the earlier snapshot, not a request to reopen decisions.

### Position
Invitesion is a web-invitation platform for every occasion: weddings, birthdays, family events, business and community events. A host drafts free, pays once to publish, and edits without limit for 12 months. Guests open a personal link, answer, leave a wish and bring a pass on the day. The product competes on a light and private guest page, depth of the reply, and tools for the day of the event, with no advertising and with the design locked to the template.

### What the research found
Seventeen platforms were studied as systems: Evite, RSVPify, Paperless Post, Punchbowl, Partiful, Luma and Joy, and the ten largest Indonesian platforms.
1. **All of them are one engine with one taxonomy.** A niche changes three things only: the designs offered, the fields asked, the modules switched on. Punchbowl drives 57 categories, RSVPify 39 use-case pages and Indoinvite 32 event types from a single system.
2. **Their modules stay in sync through the guest.** A reply changes the next reminder, replies reaching capacity close the form, a check-in updates the count. Every such rule is a change on one guest's state with consumers.
3. **In Indonesia the money is in the day of the event** (sending, desk staff, streaming at IDR 1M–6.25M), while invitations themselves sell at IDR 39k–129k.
4. **Privacy and honesty are weak across the market**: real customers shown as samples, permanent strikethrough prices, advertising on free tiers.

### What is confusing today, and the fix
| Confusion | Fix | Phase |
|---|---|---|
| Occasions are described in four lists that disagree; excluded categories slip through the gaps | one occasion registry that everything is derived from | B |
| Seven occasions ask the host another occasion's questions | five profiles (Couple, Celebrant, Family arrival, Organisation, Community) | E |
| Every backend domain has two writers, TypeScript and Rust | the Rust engine becomes the only writer in production, before launch | C |
| Each screen works out guest status for itself | one set of guest facts, written once, read by all | C |
| Three payment paths, none automated | Mayar QRIS, written once in the engine | D |
| Four build orders and several registers | one sequence, Phases A to F | done |

### What exists
The feature surface is close to complete: cover and music, replies per event with custom questions, wishes with moderation, gift details, import and self-registration, follow-up lists, a QR pass with a scanner that works offline, co-host and usher roles, seating and gift logs, a wishes book, deletion with a restore window, receipts and coupons. Thirteen of thirty feature flags are off, waiting for acceptance or a decision. The unit suite passes (947 tests). Nothing is deployed, and no real identity, payment or storage account has answered yet.

### The plan
| Phase | Delivers | Exit |
|---|---|---|
| A Baseline | the same green checks everywhere | five release-check jobs pass on one tree |
| B Category enforcement, leaks and the occasion registry | one taxonomy; excluded categories neither reachable nor creatable (ADR-O22); the design lock everywhere | the leak sweep is zero and runs as a release check |
| C Engine cutover | Rust as the only writer in production | production refuses the TypeScript writers |
| D Mayar QRIS | an order becomes paid only after the server verifies it with Mayar | every sandbox scenario passes |
| E Niche profiles | every occasion gets its own form; capacity for open events | every discoverable occasion creates a correct invitation |
| F Trust, acceptance, launch | legal texts, real accounts, the flag matrix, one real payment | the owner says go |

### Leaks
Twenty-nine are registered: four are closed, 25 are open (16 must close before launch). A crawl of 175 public pages in each language found **no** link to a template or page of an excluded category, none of their names, and no indexable page of one; the open leaks are in places a list rule cannot see (a showcase piece, one auto-generated page, a few words in editorial text, the editor's theme tab) and in data, money and repository hygiene (`../leak-register.md`).

### Waiting for the owner
1. Engine first: confirm the cutover before launch and its order (Q-O17).
2. Where the engine and its jobs run (Q-O15).
3. A Mayar sandbox account and keys (Q-O14).
4. How visitors outside Indonesia are charged at launch (Q-O13; recommended: rupiah for everyone).
5. Three scope answers on the excluded categories (Q-O16).
6. The package-manager version (Q-O12).
7. An official channel for automatic messages, or none (Q-O18; recommended: none at launch).
8. Whether the repository that is pushed starts fresh, without the old research history (Q-O07; recommended: yes).
9. Legal texts: the guest notice, the payment-processor disclosure, the retention window.
