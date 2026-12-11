//! R-03: RSVP writes (B-027, D-034…D-037) with per-link and per-address limits (B-013) and `Idempotency-Key`.
//! `js` carries the JavaScript semantics, `content` the lenient config read, `rules` and `decision` the rules, and `http`
//! the endpoints. `contracts/vectors/rsvp-rules.json` and `rsvp-decisions.json` run against both writers. `capacity` is
//! step E.4's rule, `seats` its count over the guests' rows and `waiting` the waiting list a queued reply stores
//! (`contracts/vectors/rsvp-capacity.json`); the guest's reply asks all three under the invitation's row lock (D-135).
//! `promotion` seats the waiting list by itself (D-139): both writers of `http` call it after their own statement.

pub mod capacity;
pub mod content;
pub mod decision;
pub mod http;
pub mod js;
pub mod promotion;
pub mod rules;
pub mod seats;
pub mod waiting;
