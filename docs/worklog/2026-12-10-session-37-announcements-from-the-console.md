<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-10 — Session 37: the admin console manages every announcement (a header strip and a pop-up card)
> WHAT: Worksheet of the thirty-seventh session. The owner said the promotional banner is managed by an admin from the console, that nothing is permanent text, and that it is for general content too; it is built as announcements with two placements (ADR-O38, D-126), replacing the list in code of D-124. The owner also confirmed the wizard's rule (ADR-O39). The jobs the thirty-sixth session left open ran on the merged tree.
> STATUS: HANDED OFF. One code commit, `bf691f6` (tree `d9f4ee5`), on `develop`, local and not pushed. Step E.3's fields per profile were not started. The live state is `docs/build/progress.md` §2; its "Left to do" is where the next turn starts.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/decisions.md, docs/build/verification-register.md, docs/build/engineer-handoff-prompt.md, docs/build/contracts.md, docs/build/design-system.md, docs/systems/announcements.md, docs/systems/auth.md
> GREP: worklog, session 37, announcement, announcements, promotion, banner, strip, pop-up, console, admin, site_announcements, ADR-O38, ADR-O39, D-126, D-124, D-125, wizard, stale-while-revalidate, migration 0034
> UPDATED: 2026-12-10

## Start state
- `git rev-parse --abbrev-ref HEAD`: none. The workspace was a stock scaffold with no repository (handoff §8, case 3), on a machine one minute old at 12:07:58 UTC.
- `develop` was restored from the remote at `45a25b17ab9985b50e4630b9139c2af2e02124a0` (tree `f06022c3a8452b944d1828f4c4fc992883e6953b`), the owner's merge of sessions 35 and 36. That tree is the tree the thirty-sixth session ended on, so nothing of it is missing. `git status --short` printed nothing after the scaffold's ten untracked leftovers were removed.
- `.gitignore` on the remote is the project's own again (77 lines).
- Tooling installed again: the dependencies (12.7 s), PostgreSQL 16 on port 5433, Rust 1.100.1.

## The owner's word
- The promotional banner is managed by an admin from the console. Nothing is permanent promotional text; everything is customizable.
- It is for general content, not only promotions: a discount, a new template, an emergency update.
- Light information goes in the header. A discount or a new theme can be a pop-up banner a visitor closes.
- The admin has full control from the console. Where the placeholders sit is the engineer's to decide, as long as the placement is right.
- The wizard's rule (D-125): within the same category a visitor sees the other themes of that category; a business visitor sees the other business themes.
- No bundle and no artifact; everything in the repository; work 25 to 27 minutes.

## What was built (commit `bf691f6`, tree `d9f4ee5`)
- The table `site_announcements` and migration 0034.
- `lib/announcements/rules.ts` and `lib/announcements/store.ts`: the rule and the one reader and writer.
- The console's page and three actions under `app/(admin)/admin/[entry]/(console)/announcements/`, and its menu entry.
- `app/api/announcements/route.ts`: the public read, on the reviewed public list of step B.10.
- `components/site/announcements.tsx` with its CSS module: the strip and the pop-up; `site-shell.tsx` places both.
- Removed: `lib/marketing/promotions.ts`, `components/site/promo-banner.tsx`, `tests/promo-banner.test.ts`. The documents that cited them cite the files that replaced them.
- `tests/announcements.test.ts`, 11 tests. `docs/systems/announcements.md` is the system's document.

## Decisions made in this turn
- ADR-O38 and ADR-O39 record the owner's words. D-126 holds the engineer's readings: the two placements and where they sit, the four tones, one announcement per placement, saved switched off, closed per version, the public site only, and why the pages stay rendered ahead of their visit.

## A fault the browser found
- The public read first carried `stale-while-revalidate=300`. A browser honours that directive: after the strip was edited to an urgent notice, `/business` kept showing the answer from before the edit. The directive is removed and `tests/announcements.test.ts` holds that it stays out. A unit test had not seen it; a rendered browser did.

## Checks
- `docs/build/verification-register.md` §2, this session's section, has each row.
- On the merged tree `f06022c`: job `rust` in both halves (the engine's suite 158 of 158; 18 of 18 end-to-end steps) and job `database` (15 of 15) pass.
- On tree `d9f4ee5`: job `app` passes whole (8 of 8 steps, the unit suite 1324 of 1324 on both clocks, 101 static pages, the leak sweep clean); job `database` passes (15 of 15, with migration 0034); the engine's contract step is current and the second half of job `rust` passes (18 of 18 steps).
- The whole unit suite in the repository: 1324 of 1324. The docs link check: 0 unresolved. The English-only check passes.

## Not proven
- The strip's layout shift when it arrives was measured once: 0.03 on `/templates` at 1280 px in the development preview. On a phone: 0.05 on `/pricing` at 390 px. Both are readings of the development server.
- A scheduled announcement was watched opening on an open page, with no reload, within a minute of its start. Its end reached on an open page was not watched: the rule's tests hold it.
- The tone "new design" was not rendered (it shares the information strip's colours); the information, the offer and the urgent strips were.
- One press in the browser tool landed elsewhere: of two deletes pressed one right after the other, the second ended on the preview's entry page and the row stayed (the server log shows a second action answered with a redirect there). Pressed after the page had settled, the same delete worked. What the stray press hit was not seen.

## Mistakes
- The first version of the public read cached too long for a browser (above). Found within the turn.

## Handoff
- **Next step:** E.3, item (a) of `docs/build/progress.md` §2: the form a new invitation is created with per niche profile, on both creation writers and the engine.
- **Not to be built, on the owner's word:** payment (Phase D, the card rail) and the deployment (Phase C).
- **Nothing is pushed.** No bundle and no artifact is made.
