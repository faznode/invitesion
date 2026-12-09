<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-09 — Session 28: the leak sweep as a release check (B.9), and the owner's answer on "every text"
> WHAT: Worksheet of the fifteenth engineer session. Records the owner's answer that "every text" is the invitation's content (names, dates, places), builds step B.9 (the discovery leak sweep as the last step of job `app`, with its reviewed word list pinned), and corrects the three leaks the sweep found on the tree.
> STATUS: HANDED OFF after the first turn. The live state is `docs/build/progress.md` §2; its "Left to do" is the order.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/phases.md, docs/build/leak-register.md, docs/build/decisions.md
> GREP: worklog, session 28, B.9, leak sweep, release check, reviewed words, LK-01, LK-05, PAYLOAD, WORD, every text, ADR-O31, D-113, memory, 4 GB
> UPDATED: 2026-12-09

## 1. Where the turn started
- 12:39 UTC, on the machine booted at 11:01 UTC: the same machine as the twenty-seventh session. `develop` at `f61f9bb` still held that session's seven commits; the platform's snapshot on `master` (`5a53b3e`) carried the same tree. Work continued on `develop`.
- The owner's instruction: finish what is left, B.17 and B.9 among it, and an answer to the one open reading (§2).

## 2. The owner's answer on "every text"
- The words: "for every text i mean is for editable name, date, location etc that part of customable invitation in general".
- So "every text" is the invitation's own content. The guest page's own words, its headings and button labels (`lib/invitation/guest-copy.ts`), stay the product's; no step follows. Recorded in `docs/build/decisions.md` (ADR-O31, and D-113 item 6, closed).
- As code: `OWNER_NAMED_CONTENT` in `lib/invitation/customization.ts` lists the fields that carry a name, a date and a location; `tests/customization-contract.test.ts` holds each as content with an input on the host's screens (eight cases).

## 3. Step B.9: the sweep as a release check
- **What the sweep said first** (12:41 to 12:42 UTC, on the preview's server, 169 pages per language, no failed request): exit 1. PAYLOAD 2: the Indonesian summary of `/event-types/wedding-anniversaries` carried the bare slug of an excluded category. WORD, four words in each language: two on `/family` and its two filter views (LK-01), one on four anniversary previews and the anniversary page (LK-05), one on the two pages of the company holiday party (LK-02).
- **The verdict is a pure module**, `scripts/leak-sweep-verdict.ts`: the five counted classes must be 0; a WORD match must be on the reviewed list, on a page it was read on; an entry or a page nothing shows any more fails, so the list only shrinks; a crawl that read fewer pages than the floor, or failed to read one, fails.
- **The reviewed list**, `scripts/leak-sweep-reviewed-words.json`: one word on two pages, owned by LK-02 and waiting for the owner's answer Q-O16 (a).
- **The step**, `scripts/ci/leak-sweep.sh`, the last step of `scripts/ci/app.sh`: it starts the workspace's own instance in fixture mode on its own ports and runs `scripts/discovery-leak-sweep.ts --reviewed`. It reads the development render, because a production build with placeholder Clerk keys never answers its first matched request (P-INV-010) and fixture mode exists outside production only.
- **The unit side**, `tests/b9-leak-sweep.test.ts`, eight cases: the verdict on planted findings of each class, a new word, a read word on a new page, a stale entry, a short crawl; the committed list; the wiring; and the showcase pieces read as source.

## 4. The leaks corrected
- **LK-01, closed:** the family page's showcase piece portrays a birth announcement, in English (`components/worlds/family/greeting.tsx`, `app/family/page.tsx`, two comments).
- **LK-05, closed by translation:** the anniversary designs' sample event and the anniversary page's summary and highlights are English and use no word of an excluded category.
- **The marketing registry is translated an entry at a time:** an entry says `language: 'en'` once its copy is English, and the pages label the rest `lang="id"` (`app/marketing-registry.ts`, `components/site/registry/registry-pages.tsx`). One entry is English; 200 flagged lines are left in that file.

## 5. A fault of this turn, and its rule
- The step was first run in the disposable copy with `CI_BESIDE_PREVIEW=1`, beside the preview's server, a type check and four test files. The sandbox has 4 GB; the step's development server alone held 1.7 GB. The kernel stopped the preview's server and every command stalled from about 12:46 to 12:52 UTC.
- The rule: the sweep step starts a second development server, so it is as heavy as a build. Run it with nothing else, and start the preview's server again afterwards. `scripts/ci/preview-guard.sh` refuses job `app` beside the preview unless that option is set; do not set it for this step.

## 6. Proof and what is left
The results, the trees and the list of what is left are in `docs/build/progress.md` §2.
