<!-- SUMMARY (first 7 lines — greppable) -->
# worklog — 2026-12-10 — Session 42: the capacity rule, "full names", no preloaded world face, and a replaced sandbox
> WHAT: Worksheet of the forty-second session. Step E.4's slice 1 (the capacity rule and its vectors in TypeScript and in the engine, D-131), AR-77 closed on the owner's word, AR-76's fix built and proven in a production build's font manifest. The sandbox was replaced in the middle of the session; this page says what survived, what did not, and what the next session does first.
> STATUS: HANDED OFF. `develop` holds GitHub's `4232753`, the forty-first session's six commits up to `f063122`, the code commits `cafb5bf` (tree `fbdfad3`), `5f993de` and `1fe5567` (tree `9b46ddf`, the newest code) and the records commits. Nothing is pushed. No job ran on the new tree; the engine's capacity files are proven in a scratch crate, not yet inside the engine's crate.
> OWNER: Operator (engineer)
> DEPS: docs/build/progress.md, docs/build/decisions.md, docs/build/phases.md, docs/build/audit-register.md, docs/build/engineer-handoff-prompt.md, docs/build/contracts.md, docs/systems/guest-management.md
> GREP: worklog, session 42, E.4, capacity, waiting list, seats, decideCapacity, rsvp-capacity.json, D-131, AR-76, preload, world face, font manifest, AR-77, full names, sandbox replaced, bundle, commit often, work folder
> UPDATED: 2026-12-10

## Start state
- 15:39 UTC. The platform had moved `develop` back to its snapshot commit `720d1ef`, whose files are the fortieth session's. The forty-first session's six commits were still objects in the repository (`git reflog`), and `git reset --hard f063122` on a clean working tree brought them back in the first minutes. Nothing was lost.
- The work folder, PostgreSQL, the Rust toolchain and the preview's server were up at that time.

## The owner's word
- Continue and finish what is open, not done or not proven in `phases.md` and `progress.md`.
- AR-77: "maybe full name is good". AR-76: "please fix unused fonts". "Build E.4 if possible in this turn."
- The line on the console's activity page for each change of an announcement is not important now; it may be worked on later, periodically.
- Update `progress.md` and the engineer handoff before ending, so the next agent picks up the open work.

## What was built
1. **AR-77, closed.** `publishBlockers` says "The full names on the invitation are not filled in yet." to a wedding. The rule is unchanged. Each kind of invitation now reads what its own rule asks for (`honoureeBlocker`, commit `1fe5567`, tree `9b46ddf`): a wedding the full names, a birthday the full name, a company event the name of the event or of the organisation, the ceremony types the name of the person honoured or the title of the thanksgiving, any other type the title of the invitation. The wedding's sentence is the owner's; the other four are the engineer's reading, because "full names" would be wrong where the rule asks for no person's name, and they are the owner's to change.
2. **AR-76, the fix.** `preload: false` on the face of each world (`components/worlds/family/type.ts`, `birthdays/type.ts`, `community/type.ts`). The face, its axes, its sizes and `display: swap` are unchanged.
3. **Step E.4, slice 1 of 4.** `lib/invitation/rsvp-capacity.ts`, `services/api/src/rsvp/capacity.rs` (registered in `rsvp/mod.rs`), `contracts/vectors/rsvp-capacity.json`, `tests/e4-rsvp-capacity.test.ts`, `services/api/tests/rsvp_capacity_vectors.rs`. The seven readings are D-131. No reply writer, page or stored field uses the rule.
4. `tests/ar76-ar77-faces-and-full-names.test.ts` holds items 1 and 2 in source.

## What ran, and on which text
| When | What | Result |
|---|---|---|
| Before the replacement | A production build of the job copy with the three `type.ts` files changed | exit 0; `next-font-manifest.json` lists 2 files for each of `/`, `/pricing`, `/templates`, `/family`, `/birthdays`, `/community`; the build of tree `5a838fb` listed 5 for each |
| Before the replacement | `tests/e4-rsvp-capacity.test.ts` | 7 of 7 |
| Before the replacement | `cargo test --test rsvp_capacity_vectors` on the first text of the engine's files | 5 of 5 (compiled in 18.91 s) |
| After it, on `cafb5bf` | `tests/e4-rsvp-capacity.test.ts`, `tests/ar76-ar77-faces-and-full-names.test.ts`, `tests/b037-trial-wizard.test.ts`, `tests/e7-skip-the-date-for-now.test.ts` | 27 of 27 |
| After it, on `cafb5bf` | `tsc --noEmit` | exit 0 |
| After it, on the code of `cafb5bf` | The whole unit suite (`pnpm test`) | 1369 of 1369, exit 0 |
| After it, 15:54 UTC | The engine's two files as committed, in a scratch crate with `serde_json` 1.0.157 alone, compiler 1.100.1 | compile; 5 of 5; `cargo clippy --all-targets -- -D warnings` exit 0; `rustfmt --check` named the layout of one enum variant, fixed by the formatter in `5f993de`, then exit 0 |
| After it, 15:56 UTC | A rendered browser on the preview's development server (agent-browser's Chrome 159.0.8154.59) | `/pricing` requests two font files, 50.5 KiB, the root layout's two, and no world face; `/family`, `/birthdays` and `/community` each request three, the third being the world's own face (117.8, 29 and 128.2 KiB), which `document.fonts` reports as loaded and the headline's computed family names first; each page carries two font preload links, the root layout's |
| After it | The preview, `/` | 200 |
| On `1fe5567`, the newest code | `tsc --noEmit` exit 0; the whole unit suite, 1371 of 1371, 0 failed, exit 0; `tests/ar76-ar77-faces-and-full-names.test.ts` | 5 of 5 for the file |

## The replacement (15:49 UTC)
- A tool call answered "Vercel Sandbox not found". The next one ran on a new machine, up 0 minutes. Its `.git` was a clone of a bundle of `HEAD` (`f063122`). Every uncommitted file of the session was gone: the ten files of items 1 to 4.
- `/vercel/share/work` was gone with it: the Rust toolchain and its build cache, the jobs' PostgreSQL, Chrome for Testing, Lighthouse, the job copies and their `node_modules`. The project's own `node_modules` and the preview's server were there.
- The files were written again from the session's own text and committed at once (`cafb5bf`, 15:51 UTC). Two edit calls were refused at first, because the tool believed the files already changed; reading each file again cleared it.
- The engine's two files were re-laid by hand for the project's `rustfmt.toml` (120 columns, `use_small_heuristics = "Max"`): line breaks, a `let … else` on one line, a named index variable in the test, one `expect` message. **That text was compiled afterwards by itself (the table above), not yet inside the engine's crate.**

## Not done, not proven
- **AR-76 in a browser on a production build.** The production server started by hand answered 500, from the session's own environment for it (the build had passed); about five minutes went into finding its settings one by one. Use the job's script next time.
- **The engine's capacity files inside the engine's own crate:** job `rust` has not run on them. By themselves they compile, pass and are clean under clippy and rustfmt (the table above).
- **Step E.4, slices 2 to 4** (`progress.md` §2 item 6).
- **Jobs `app`, `rust`, `database`, `product-gates` on tree `fbdfad3`:** not run.
- AR-77's sentence was not read on the invitations page in a browser.

## For the next session
1. The rest of the tooling of handoff §3: the Rust toolchain and agent-browser's Chrome are back; the jobs' PostgreSQL, Chrome for Testing and Lighthouse are not.
2. Job `rust`; fix what it names in the two capacity files.
3. AR-76 in a browser on a production build, with the job's own server.
4. The jobs on the new tree.
5. Step E.4, slice 2.
6. Commit after every group of files and before any long command.
