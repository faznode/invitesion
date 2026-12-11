<!-- SUMMARY (first 7 lines — greppable) -->
# 07-canonical-flows.md — the invitation process end to end, and the one guest-state model every module reads
> WHAT: How an invitation is made, paid, shared, answered, run on the day and closed, step by step; the guest-state model that keeps the modules in sync (D-082); how the flows differ per occasion profile. Each step says what works today and what gates it.
> STATUS: v2, 2026-12-05. "Today" is code and fixture evidence only; no signed-in step has been accepted with a real identity provider (DA-01). §3 is PROPOSED design that reuses columns and events that already exist. Competitor steps are their own claims (`competitor-systems-study.md` §4). The step-by-step history of how each flow was built is `invitation-research/09-masterplan/_archive/v1-2026-12-04/07-canonical-flows.md`.
> OWNER: Research agent
> DEPS: invitation-research/01-codebase-audit/flows.md, invitation-research/03-teardowns/_flows/, competitor-systems-study.md, 05-feature-matrix-and-gaps.md, 06-backlog.md, 08-template-system-and-harness.md, 09-backend-and-frontend-architecture.md, 10-data-privacy-security-payments.md
> GREP: flow, journey, process, creator, guest, host, day of, after the event, guest state, state model, outbox, sync, reminder, profile
> UPDATED: 2026-12-05
> CARRIED 2026-12-05 from `invitation-research/09-masterplan/07-canonical-flows.md`, which is frozen. **This copy is the maintained one.** A path that starts with `invitation-research/` points into the research archive; the owner may remove that folder, and such a path is then history, not a dependency.

## 1. The process on one line
```
choose an occasion and a theme → type names and date → sign in → edit content → pay once → publish
   → add guests → send each a personal link → guests open, answer, wish → host follows up
   → the day: pass, scan, greet, seat → afterwards: thanks, wishes book, deletion
```
This is the **personal-link** family every Indonesian platform uses (`03-market-and-competitors.md` §1), with two things the others do not have: content is edited freely while the design stays the template's (ADR-O16), and the host pays once at publishing with no advertising (ADR-O02). A step is one screen or one deliberate action.

## 2. Creator: from the catalog to a shareable link
| # | Step | Today | Gate before launch |
|---|---|---|---|
| 1 | Browse the catalog by occasion | Built. Excluded categories are in no list (measured, P-INV-011); their own pages still answer by direct address until step B.12, and creation still accepts them until step B.11 | Phase B: lists come from the occasion registry; a sitemap exists |
| 2 | Type names and a date on a theme and see the real invitation, before any account | Built behind `FLAG_CREATION_WIZARD` (off); nothing is stored until sign-in | Phase E: the wizard asks the profile's first fields. Phase F: accepted with a real sign-in round trip |
| 3 | Sign in or sign up; the typed draft is kept; one draft is created whatever the retries | Built | Phase F (DA-01) |
| 4 | Edit content with the invitation beside the fields | Built; autosave behind `FLAG_EDITOR_AUTOSAVE` (off). A stale tab is refused with a choice, never overwritten. A change to a locked design field is refused (422) | Phase B: the lock moves into the shared write path (LK-20) |
| 5 | Switch theme inside the paid tier, keeping the content | Built; a Premium theme below the entitlement is refused (403) | Phase B: only discoverable themes of the invitation's own profile (LK-03) |
| 6 | Pay | Built up to the provider: the server's price, one order per checkout key, one settlement writer. The customer cannot yet pay automatically | Phase D: Mayar QRIS. The order becomes paid only after the server has verified the transaction with Mayar; returning to the site proves nothing (`10-data-privacy-security-payments.md` §4) |
| 7 | Publish; the share screen shows the link and its preview image | Built; publishing is refused without a paid order and writes no configuration | — |

**Target:** six steps or fewer from the catalog to a shareable link for a basic theme. Enviory claims three steps to a shared trial and Indoinvite a draft in two; both take payment later than we do (after a published trial, or at sharing). Moving our payment step is a pricing experiment (B-040), not launch work.

## 3. The guest-state model (D-082, PROPOSED)
**Why.** Every rule by which competitors keep their modules in sync is the same shape: something changes on one guest, and other parts react (`competitor-systems-study.md` §3). Invitesion already stores most of those facts, but each screen works its own status out of them. One model, written once, removes the drift (duplicate 8 in `05-feature-matrix-and-gaps.md` §3).

**The facts about one guest of one invitation.** They are timestamps, not a single status, because a guest can be opened, reminded and answered at once.
| Fact | Meaning | Stored today | Written by |
|---|---|---|---|
| invited | the guest is on the list | the guest row | roster writer |
| delivered | the host sent or marked the personal link as sent | `guests.sent_at` | roster writer |
| opened | the guest opened the invitation; how often | `guests.opened_at`, `opened_count`; a `VIEW` event | views writer |
| answered | the reply, the party size, and the reply per event | `guests.rsvp_status`, `attending_count`, the answer columns; an `RSVP` event | RSVP writer |
| wished | the guest left a wish | `guest_messages`; a `GUESTBOOK` event | wishes writer |
| reminded | a reminder was sent after delivery; when and how many | **not stored** | to add: roster writer |
| arrived | the guest was checked in | `guests.checked_in_at`; a `CHECKIN` event | roster writer (desk or manual) |
| thanked | the post-event message reached this guest | **not stored** | to add, with the post-event module |

**Rules.**
1. **One writer per fact**, in the engine (`09-backend-and-frontend-architecture.md` §3). No screen writes a fact directly.
2. **Every change appends one event** in the same transaction as the fact. The event log is the existing `analytics_events` table, which already carries `VIEW`, `RSVP`, `GUESTBOOK` and `CHECKIN`; two kinds are added (`REMINDED`, `THANKED`) and `SENT` is recorded where today only the column changes.
3. **Everything else is a consumer.** It reads facts or events and writes nothing back to them.

| Consumer | Reads | Exists today |
|---|---|---|
| The host's follow-up lists (not opened; opened without an answer) | delivered, opened, answered | yes (D-051), computed in its own module |
| Totals by group and by event; the forwarded digest | answered, arrived | yes |
| The reminder message the host sends with one tap | the guest's list, which decides the wording | yes; the reminder itself is not recorded |
| The desk: counts, the greeting screen | arrived | yes, behind a flag |
| Exports | all | yes |
| Capacity: closing replies or opening a waiting list | answered, summed per event | no (Phase E) |
| Automatic reminders through an official channel | delivered, opened, answered, reminded | no; waits for Q-O18. When built, it is a job that reads events, never a second status |
| The post-event message and photo request | arrived or answered yes | built behind a flag (D-070); becomes a consumer |

**Stages for display.** Where a single word is needed (a badge on the guest list), it is derived, never stored: *invited → delivered → opened → answered (yes, no, maybe) → arrived → thanked*, with *reminded* shown as a count beside it.

**Compatibility.** No stored column is renamed. The two missing facts are additive columns with their event kinds. Screens move to the shared read one at a time; until then they keep working as now.

## 4. Guest: open, answer, take part
1. Tap the personal link in WhatsApp. The preview card shows the names and the date.
2. The cover greets the guest by name. “Open invitation” opens it and starts the music, with a visible pause control.
3. Read: the people, the events in their own time zone with a countdown and add-to-calendar, the story and gallery, the map after a tap.
4. Answer: attending, not attending or maybe, the party size within the host's allowance, any custom questions, an answer per event. Events the guest is not invited to are not shown to that guest.
5. Leave a wish (moderated if the host chose so).
6. See gift details when the link is personal: accounts with copy buttons and the host's own QRIS image.
7. Optional: share the invitation link or a story image; switch to large text; open the pass for the day.

**Today:** all seven are built; step 7's pass is behind `FLAG_GUEST_PASS` (off). Replies and wishes are limited per link and per address and replayed safely on a double submit (D-071, D-072). A guest needs no account at any step.
**Targets:** an answer in two actions after the cover; the page within the harness budgets; replies and wishes work without client scripts.

## 5. Host before the event
| Step | Today |
|---|---|
| Add guests: by hand, by paste or CSV as one undoable batch, or by a self-registration link whose requests the host approves | Built; self-registration behind `FLAG_SELF_REGISTRATION` (off until the notice text is approved) |
| Group guests; choose which events each guest is invited to; set the allowance | Built |
| Send each guest a personal link from the host's own WhatsApp, with an editable message | Built (one link builder, D-050). Nothing is sent automatically |
| Follow up: who has not opened, who opened without answering; one tap sends a reminder; a CSV export | Built (D-051) |
| Watch totals by group and event; forward a counts-only digest | Built |
| Invite a co-host or an usher with a one-time link | Built behind `FLAG_TEAM_ACCESS` (off until DA-01) |

**Target:** every guest reachable in one tap; no unofficial WhatsApp gateway (Q-O18 decides any automatic channel).

## 6. Host on the day
Ushers open the scanner on a phone → scan the guest's pass by camera or handheld scanner, or find the name → the greeting screen shows the name → the count updates. Scans wait on the device without a signal and keep their own time. A guest arrives once, whichever desk or path records them.
- **Today:** built behind `FLAG_GUEST_PASS` (off); each invitation also opts in. Seating, souvenirs and a gift log with totals per family are built behind `FLAG_HOST_LOGS` (off), owner only.
- **Target:** three seconds or less per guest at the desk. Not yet measured on a device.

## 7. After the event
The invitation stays readable for its active period → the host posts a thank-you and, if they allow it, guests share photos the host approves → the host downloads the wishes book → the host may delete the invitation, restore it during a window, and it is purged after.
- **Today:** the thank-you with photos (`FLAG_POST_EVENT_MEMORY`), the wishes book (`FLAG_WISHES_BOOK`) and deletion (`FLAG_INVITATION_DELETION`) are built and off. The first waits for the guest-photo notice, the last for the retention window (both need the owner and legal text, LK-12).

## 8. How the flow changes per profile
The steps above are the Couple profile's. The others use the same engine with different defaults (`08-template-system-and-harness.md` §3 and §4).
| Profile | What differs |
|---|---|
| Celebrant (birthday, graduation, retirement) | one honoured person; a reply per event is offered, not on; gifts are offered, not on |
| Family arrival (baby shower, gender reveal) | the parents and the expected child lead; no programme block |
| Organisation (corporate and professional events) | the organiser's mark and the programme lead; custom questions are on; the pass and the desk are on; gifts are not offered; **capacity** applies |
| Community (community events, reunions, shows) | **self-registration is the default way in**; an open reply; the desk is on; **capacity and a waiting list** apply |

## 9. Reseller workspace (after launch)
A reseller creates a workspace, assigns their own invitations to it as client invitations and invites staff as manager or desk. Built behind `FLAG_WORKSPACES` (off) with the credit ledger's mechanics only (D-067). Selling credits needs the automated payment (Phase D) and published partner prices (owner).
