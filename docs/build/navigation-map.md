<!-- SUMMARY (first 7 lines — greppable) -->
# navigation-map.md — where each task lives today, what to consolidate, and one proposed map
> WHAT: The navigation Invitesion ships today, read from the route tree and the two shell components; the duplicate and dead-end entries found; and a proposed map with one canonical destination per primary task for public pages, the customer workspace, the editor, the guest experience and admin operations.
> STATUS: PARTIAL, 2026-12-05 (seventh session). §2 and §3 are read from code and say which file. §4 is PROPOSED and needs the owner. The per-action table the owner asked for (role, data source, backend operation, states) is NOT written: it needs the handlers, `contracts.md` and `design-system.md` §9, which this session did not read (comparison-matrix.md §4, P-3).
> OWNER: Architect; the owner decides §4
> DEPS: comparison-matrix.md, design-system.md, contracts.md, phases.md, ../../app/(customer)/dashboard/customer-shell.tsx, ../../app/(customer)/dashboard/invitations/[id]/manage/manage-center.tsx, ../../components/site/site-header.tsx, ../../components/site/site-footer.tsx
> GREP: navigation, menu, sidebar, manage center, module, dead end, duplicate, canonical destination, check-in, guests, first run, admin console

## 1. Sources
The route list is `find app -name page.tsx` on tree `1c892a2`. Menu entries are read from the components named in each table. Nothing here was clicked through in a browser in this session except `/`, `/templates`, `/pricing` and `/rsvp`, which answer 200 on the fixture preview (`evidence/account-flows-2026-12-05.json`, flow A-INV-00).

## 2. Navigation today
### 2.1 Public
| Entry | Destination | Source |
|---|---|---|
| Templates, with a style filter | `/templates`, `/templates?style=…` | `components/site/site-header.tsx` |
| Sign in, Start free | `/sign-in`, `/sign-up` | `components/site/site-header.tsx` |
| Templates, Pricing, RSVP, Resources, Help centre, Sign in, Sign up | `/templates`, `/pricing`, `/rsvp`, `/resources`, `/resources/help-center`, `/sign-in`, `/sign-up` | `components/site/site-footer.tsx` |
| Occasion pages | `/weddings`, `/birthdays`, `/family`, `/business`, `/community`, `/event-types`, `/event-types/[slug]`, `/features`, `/features/[slug]` | route tree |
| Create from a template | `/buat/[slug]`, `/buat/pratinjau`, `/buat/simpan` | route tree |

### 2.2 Customer workspace: the shell
Six entries, two of them behind a switch (`app/(customer)/dashboard/customer-shell.tsx`, the `items` list):

| Entry | Destination | Shown when |
|---|---|---|
| Overview | `/dashboard` | always |
| My invitations | `/dashboard/invitations` | always |
| Guests & RSVP | `/dashboard/guests` | always |
| Choose a theme | `/dashboard/templates` | always |
| Receipts | `/dashboard/receipts` | `receiptsEnabled` |
| Workspace | `/dashboard/workspace` | `workspacesEnabled` |
| Profile & account | `/dashboard/profile` | always (avatar) |

Routes that exist under `/dashboard` and are **not** in the shell: `/dashboard/planner`, `/dashboard/planner/[id]`, `/dashboard/event-blueprint`.

### 2.3 Per invitation: the manage center
`app/(customer)/dashboard/invitations/[id]/manage/manage-center.tsx` lists fifteen modules, each with a status word of its own. The word and the destination are the file's:

| Module | Status in code | Destination |
|---|---|---|
| Overview | Active | none (the page itself) |
| Invitation Website | Active | `edit` |
| Registration & RSVP | Configurable | none read |
| Guests | Active | `guests` |
| Wishes | Active | `wishes` |
| Custom Questions | Foundation | **none** |
| Meals & Dietary | Foundation | **none** |
| Communications | Integration required | **none** |
| Check-in | Active | `guests`; under a condition not read in this session, `checkin` |
| Seating | Foundation | **none** |
| Secondary Events | Configurable | none read |
| Tickets & Donations | Integration required | **none** |
| Analytics & Export | Active | not read |
| Planner | Active | `planner` |
| Settings | Configurable | none read |

The same file adds two entries outside that list, with destinations `logs` and `team`. Routes that exist per invitation and were not found in the module list: `cards`, `history`, `insights`, `kenangan`, `checkout`.

Actions on the invitations list (`app/(customer)/dashboard/invitations/page.tsx`): open manage, edit, planner, checkout; `publish`, `unpublish`, `restoreInvitation`, `deleteInvitation`.

### 2.4 Guest
`/i/[slug]`, `/i/[slug]/[guestSlug]`, `/i/[slug]/[guestSlug]/pass`, and the files an invitation serves (`calendar.ics`, `card.png`, `story.png`). Joining: `/daftar/[token]`, `/gabung/[token]`, `/gabung/ruang/[token]`. Preview access: `/preview-access`, `/preview/[id]`.

### 2.5 Admin console
Folders under `app/(admin)/admin/[entry]/(console)/`: activity, coupons, customers (and one customer), general, invitations, orders, profile, security, templates (and one template); a login page beside them. The console's menu component (`admin-shell.tsx`) was not read: the order and labels of its menu are not stated here.

## 3. What to consolidate, gate or remove
| # | Finding | Evidence | Proposal |
|---|---|---|---|
| N-1 | Five module cards have no destination: Custom Questions, Meals & Dietary, Communications, Seating, Tickets & Donations | the module list, statuses `Foundation` and `Integration required` | leave them out of launch navigation, or show them as unavailable with the reason; never a card that opens nothing |
| N-2 | "Check-in" has two destinations (`guests` and `checkin`) | the module list and its conditional entry | one destination, the check-in screen; the roster keeps a shortcut to it |
| N-3 | Guests appear at two levels: `/dashboard/guests` in the shell and `guests` per invitation | the shell list; the route tree | keep the per-invitation roster as the place of work; the shell entry becomes a chooser that opens it. Needs a look at what `/dashboard/guests` shows today |
| N-4 | Planner appears at two levels: `/dashboard/planner` (not in the shell) and `planner` per invitation | the route tree | decide which one is canonical; the other redirects |
| N-5 | Two ways to start a draft: `/buat/[slug]` and `/dashboard/templates/use` | the route tree | one first-run path (comparison-matrix.md §4, P-1); both must refuse an excluded category first (B.11) |
| N-6 | `/dashboard/event-blueprint` is reachable by address and in no menu read here | the route tree | confirm whether it is launch scope; if not, gate it |

None of these is verified in a browser. Each is a reading of two files and the route tree, and each needs a fixture walk before it is closed.

## 4. Proposed map (PROPOSED: the owner decides)
One canonical destination per primary task. A shortcut may point to it; it may not duplicate it.

| Surface | Primary task | Canonical destination | Shortcuts |
|---|---|---|---|
| Public | Choose a design | `/templates` | occasion pages, the home page |
| Public | See the price | `/pricing` | — |
| Public | Start | `/sign-up`, then the first-run path | "use this template" on a template page |
| Workspace | See my invitations | `/dashboard/invitations` | Overview |
| Workspace | Start a draft | one path, to be chosen (N-5) | Choose a theme |
| Workspace | Receipts, account | `/dashboard/receipts`, `/dashboard/profile` | — |
| Per invitation | Edit content | `…/edit` | manage center, the list |
| Per invitation | Guests and replies | `…/guests` | the shell's Guests entry (N-3) |
| Per invitation | Check-in | `…/checkin` | the roster (N-2) |
| Per invitation | Wishes, insights, team, history, logs | `…/wishes`, `…/insights`, `…/team`, `…/history`, `…/logs` | manage center |
| Per invitation | Pay and publish | `…/checkout`, then `publish` on the list | manage center |
| Guest | Open, reply, pass | `/i/[slug]/[guestSlug]`, `…/pass` | — |
| Admin | Orders, customers, invitations, templates, coupons, activity, settings | the console folders of §2.5 | — |

## 5. Not done
- The per-action table: destination, allowed role, data source, backend operation, and the empty, error and success states of each launch-visible action.
- An acceptance walk from each visible entry to a usable outcome.
- The admin console's menu.
- Any update to `design-system.md` or `contracts.md`.
