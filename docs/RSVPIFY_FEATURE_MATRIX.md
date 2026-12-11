<!-- SUMMARY (first 7 lines — greppable) -->
# RSVPify public feature matrix → Invitesion
> WHAT: Map a public feature taxonomy to Invitesion capabilities, not a brief for copying a design.
> STATUS: Historical, in progress as of 2026-07-17. Use `build/progress.md` for current status.
> OWNER: Architect
> DEPS: PROJECT_OVERVIEW.md, DATABASE_SCHEMA.md
> GREP: RSVPify, feature matrix, event platform
> UPDATED: 2026-12-11 (B.17 translation of the 2026-07-17 snapshot)

## Public sources used
- https://rsvpify.com/features/
- https://rsvpify.com/event-registration/
- https://rsvpify.com/online-rsvp/
- https://rsvpify.com/guest-list-management/
- https://rsvpify.com/event-check-in-app/
- https://rsvpify.com/seating-chart-maker/
- https://rsvpify.com/menu-options/
- https://rsvpify.com/email-blasts/
- https://rsvpify.com/secondary-events/
- https://rsvpify.com/sell-tickets/
- https://rsvpify.com/event-website-builder/

This July review used public pages only, without accounts, session material or private demonstrations. It is distinct from subsequent research in the build guide.

## Feature groups at the time of review
| Public feature group | Invitesion use | July status | Implementation or next requirement |
|---|---|---|---|
| Event websites and online invitations | One site per event | Active | Keep the editor connected to the public renderer. |
| Online RSVP, registration and embedded RSVP | Responses and registration forms | Partial | Guest rows already held responses; forms and custom questions were additive configuration. |
| Guest lists, tags and filters | Event-specific roster | Active | `/dashboard/invitations/[id]/guests` with basic categories and tags. |
| Menu and dietary options | Food preferences and allergies | Configuration only | Per-event setup; persist guest answers after the interaction and data model are approved. |
| Communications | Reminders and delivery status | Partial | WhatsApp deep links and manual sent state did not establish provider delivery or reminders. |
| Check-in and QR | Admissions | Manual | Scoped manual check-in and analytics. QR scanning was a later step. |
| Seating charts | Tables and seat assignments | Configuration only | Validate the contract before drag and drop. |
| Secondary events | Additional sessions or agenda items | Configuration only | Invitation-specific sessions; guest eligibility to follow. |
| Tickets and donations | Participant payments | Integration required | Keep the invitation purchase separate. The original note named Midtrans; that choice was superseded on July 27. Attendee payments require their own gateway and payout decisions. |
| Dashboard, analytics and export | Operational summary and exports | Partial | RSVP and check-in metrics existed; CSV export was planned. |
| Corporate, private and virtual events | Different types of events | Partial | The six original forms were wedding, birthday, aqiqah, tasyakuran, khitanan and corporate. Do not impose wedding terminology on other forms. |

## Architecture decisions
1. Scope every event menu to `/dashboard/invitations/[id]/…`. A mutation must never implicitly target the latest invitation.
2. Store setup that does not require live queries in `invitations.config`: form settings, meal options, draft seating plans, secondary sessions, ticketing policy and communication copy.
3. Live guest responses, party sizes, delivery and open state, and check-in belong in `guests`, not the config JSON.
4. Append RSVP and check-in events to `analytics_events`. Scope every dashboard calculation to the invitation.
5. Do not call provider delivery, camera scanning, attendee payments, email or payouts active without integrations and end-to-end evidence.

## Original implementation sequence
1. Invitation control center with reachable capabilities and honest status.
2. Guest creation, RSVP updates, sent state, manual check-in and analytics.
3. Deadline, capacity, additional guests and question definitions, then answer persistence once approved.
4. Save and read back meal, communications, seating and secondary-event configuration.
5. Analytics exports, QR scanning and ticketing only after validating migrations, API and provider contracts.

## Product boundaries
Invitesion sells each invitation once, rather than selling a subscription. Ticket payments cannot replace the invitation order. The reference provides feature categories and hierarchy only. All Invitesion design and copy must be original.
