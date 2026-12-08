<!-- SUMMARY (first 7 lines — greppable) -->
# Worklog — pass 6: hero motion as footage, rail sliding
> WHAT: Category heroes stop reacting to the cursor (ambient canvas, rings, festoon, seats, homepage fan); horizontal rails snap to the gutter with contained overscroll.
> STATUS: DONE (slice) — owner review pending
> OWNER: Operator
> DEPS: components/ambient/ambient.tsx, components/three/scenes/*, components/worlds/shared/*.module.css
> GREP: hero, ambient, pointer, cursor, hover, rings, festoon, seats, occasion-fan, rail, scroll-snap, overscroll
> UPDATED: 2026-12-04

## Why
Owner asked that each category hero read like an animated background image: the scene keeps moving, but hovering
(or moving the cursor across the hero) must not steer it. Owner also asked for careful attention to how content
slides inside each category.

## What changed
- `components/ambient/ambient.tsx`: the living layer no longer listens to `pointermove`, `pointerdown` or
  `pointerleave`. Painters receive a frozen "no pointer" state and `energy: 0`, so all six scenes (bloom, grove,
  lanterns, party, planes, ribbons) play on their own clock. Tap-to-poke on the empty field is gone too.
  Reduced motion and save-data still draw one finished still frame.
- `components/three/scenes/rings.tsx`: drag-to-spin and cursor tilt removed; the rings self-turn at the same
  0.3 rad/s pace with a small clock-driven sway. The wedding hero drops `interactive` and the
  "drag the rings to turn them" note.
- `components/three/scenes/festoon.tsx`: the cursor-proximity glow is replaced by a slow warm swell that travels
  along the string by itself (off under reduced motion).
- `components/three/scenes/seats.tsx` and `occasion-fan.tsx`: cursor-driven camera/group tilt replaced by a slow
  clock sway. The fan's per-card hover lift stays because those cards are links.
- Birthday balloons still pop on a deliberate tap or the "Pop a balloon" button; hovering does nothing.
- Rails (`catalog.module.css .rail`): `scroll-padding-inline: var(--gutter)` so snapped posters land on the text
  column; `overscroll-behavior-x: contain` (no browser back-swipe / page jolt); smooth programmatic slides with an
  instant fallback for reduced motion. Same overscroll containment on the ledger, wedding agenda, business sheet,
  homepage hero options and testimonial board.
- Wedding hero side card: time and venue on separate lines (as printed invitations do), so nothing orphans.

## Verification
- `pnpm typecheck` exit 0. No tests pin the touched files (grep over `tests/*.ts`).
- Browser (1440 px, WebGL): `/weddings`: rings stage `data-interactive=false`, cursor `auto`, bloom canvas live,
  drag hint absent. `/community`: festoon ready, lanterns live, no console errors.

## Open
- Bloom garden only reads faintly in the first seconds of the wedding hero; worth a density/colour review.
- Per-category content audit against Evite/RSVPify/Indonesian references (greeting cards, RSVP forms) continues next pass.
