<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-10 — Session 36: the promotion strip in the header area, and the wizard's own occasion first
> WHAT: Worksheet of the thirty-sixth session. The owner answered where a promotional banner goes ("in the header area, like a Black Friday banner"); it is built as a strip fed by one list that ships empty (D-124). Step E.7's first slice is built: the creation wizard offers the visitor's own occasion first, then its browsing group (D-125). AR-50, open since the fourteenth session, is closed: the wizard renders in the owner-review preview.
> STATUS: HANDED OFF. Two code commits, `3cb7735` and `8aa70b2`, on `develop`, local and not pushed. Step E.3's fields per profile were not started. The live state is `docs/build/progress.md` §2; its "Left to do" is where the next turn starts.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/decisions.md, docs/build/audit-register.md, docs/build/engineer-handoff-prompt.md, docs/build/design-system.md, docs/systems/auth.md, docs/systems/template-catalog.md
> GREP: worklog, session 36, promotion, promo banner, Black Friday, header, strip, D-124, wizard, wizardThemeOptions, D-125, D-123, E.7, AR-50, hasSession, fixture mode, Clerk, Standard, Time zone
> UPDATED: 2026-12-10

## Session goal
The owner's instruction: continue from where the last turn stopped and finish what is not done or not proven, Phase E included; work the whole turn; update the handoff and the progress page before stopping. One answer to the question D-123 left open: "like any other promotional banner, its stay in header area like black friday promotional banner etc."

## Start state (10:18:58 UTC)
- The thirty-fifth session's machine (booted 09:12:46 UTC). `.git` intact: `develop` at `49d6d25` (tree `6dbcd7c`), the working files equal to it; `HEAD` on the platform's branch `master` at `d636178`, the same tree.
- PostgreSQL 16 on port 5433 accepting connections; the preview's server answering; the Rust toolchain under `/vercel/share/work/rust` with a warm build folder.

## Progress log
- [x] **The promotion strip** (commit `3cb7735`, tree `36bac05`; D-124). `lib/marketing/promotions.ts` (the list, empty; the window; the worlds; the faults of an entry), `components/site/promo-banner.tsx`, the `banner` slot of `site-header.tsx`, `site-shell.tsx`, the strip's rules in `header.module.css`, `tests/promo-banner.test.ts` (6).
- [x] **The wizard's list** (commit `8aa70b2`, tree `bb25eab`; D-125). `wizardThemeOptions` in `lib/invitation/theme-switch.ts`; `app/create/[slug]/page.tsx` and `trial-wizard.tsx`; `tests/e7-wizard-designs-of-the-occasion.test.ts` (5); one pin of `tests/b032-memorial.test.ts` follows.
- [x] **AR-50 closed** (same commit). `hasSession()` in `lib/auth/clerk-user.ts`; `tests/ar50-wizard-renders-in-fixture-mode.test.ts` (2).
- [x] **English where the work passed:** "Standar" → "Standard" (the wizard and its save page), "Zona" → "Time zone".
- [x] Records: D-124 and D-125 (`decisions.md`), AR-50's row (`audit-register.md`), `design-system.md`, `docs/systems/auth.md`, `docs/systems/template-catalog.md`, `progress.md`, the handoff's start state.
- [ ] Step E.3 (a) to (d): not started. See `progress.md` §2, item 6.

## What was read in a rendered browser
- **The strip, with one temporary entry (removed before the commit).** 836 by 835 px, `/`: the header's first child, 44 px, ink ground and white text, the header 120 px. 390 by 844 px, `/pricing`: three lines, 69 px, the dismiss button inside the window, no sideways scroll. Scrolled down, the header leaves with the strip; on the first scroll up it is back at 0. Dismissed: gone, the dismissal stored, and no strip on `/templates` afterwards.
- **The strip, with the list empty (as committed).** No strip on `/` and `/weddings`; the header 76 px.
- **The wizard, flag on, fixture host.** `/create/keynote`: 15 designs, "Keynote" first and chosen, each other design named by its occasion, the line "Your occasion: Conference. Planning another kind of event? Browse every design". `/create/silver-years`: the four anniversary designs. `/create/sage-garden`: answers 200, first step "1 · NAMES", 17 designs, the label "Time zone".

## Mistakes of this session, corrected in it
- **A known finding was almost recorded as a new one.** The wizard's error in fixture mode was written into a test's name and a comment as "AR-75" before the audit register was read; the register has it as AR-50 since the fourteenth session. The test and the comment were renamed before the commit. Search the register before numbering a finding.
- **A wrong statement about the machine reached `progress.md` and was removed.** `which cargo` printed nothing and the page said the machine had no Rust toolchain; the toolchain is under `/vercel/share/work/rust`, off `PATH`. The page was corrected in the same turn, and the handoff now says where to look.
- **The first wizard list was narrower than the owner's words.** The first build offered the occasion's own designs only, which leaves thirteen occasions with a single design; the owner's example ("business options") names the group. It was rebuilt as own occasion first, then the group, before any commit.
- **One browser check proved nothing and is not cited.** A field named `errorOverlay` tested for an element the development server always renders; the screenshot, not that field, shows the page without an error.

## Checks
- Type check: exit 0 after each step (last 10:28:41 UTC).
- Unit suite, whole: 1312 of 1312 in 84 s, on the strip's code (10:22:08 UTC).
- The wizard's files: 42 of 42 over five test files (10:27:24 UTC), 24 of 24 over four after the rename (10:28:23 UTC).
- Job `app`: PASS, 8 of 8 steps, exit 0, 10:29:01 to 10:37:29 UTC on one export of tree `bb25eab`'s code; the unit suite 1319 of 1319 on both clocks; the production build free of warnings (216 s); the leak sweep (95 s).
- Job `database`: PASS, 15 of 15, exit 0, 10:37:29 to 10:37:56 UTC.
- Job `rust`: not run. Queued behind the two and cancelled at 10:36:15 before it started (see the next section). The turn changes no file under `services/api`.

## The preview's server was stopped during job `app`
- Job `app` was started beside the preview's server (`CI_BESIDE_PREVIEW=1`) on a machine of 4 GB, and browser checks plus one edit that makes the preview compile were run while it built. The kernel stopped the preview's server for memory (`dmesg`: a `next-server` of 1.6 GB), and one shell command was stopped with exit 137.
- The server was started again with `pnpm run dev` at 10:37:40, after the job's last step. The engineer stopped a first start (10:36:20) within a minute, because the job's leak sweep was running its own development server (1.8 GB) and the two would not fit.
- It answers: `/` with a header of 76 px and no strip; `/create/keynote` not found with the flag at its default.
- **Lost with the restart:** the preview's database is seeded anew, so the drafts made in the preview in earlier turns are gone (the fixture host's invitations 9 and 10). No file of the repository was affected.
- The rule: stop the preview's server, run job `app`, start it again, and run nothing else meanwhile (`scripts/ci/preview-guard.sh`).

## Not done, not proven
- Step E.3 (a) to (d), E.4, and the rest of E.7 (`progress.md` §2, items 6 and 7).
- The strip: a promotion limited to one world and the strip over a dark occasion field were not read in a browser.
- The wizard: the signed-out wording and a save after choosing another occasion's design were not read. (The phone width was read after the commit, 10:31 UTC: 15 designs in one column at 390 px, no sideways scroll.)
- AR-44 on a public page: looked at and still open. No published invitation of the fixture on the corporate form has an agenda or a speaker, and publishing the host's draft goes through the checkout (`progress.md` §2, item 6 (c) names the way to prove it).
- The seventh test of `tests/promo-banner.test.ts` (who may carry the strip) was added after job `app` took its copy: it ran on its own, 7 of 7, and is not part of that job's result.
- Job `product-gates` was not run.

## Handoff
Start at `docs/build/progress.md` §2, "Left to do". The working files are the last commit; nothing is half done.
