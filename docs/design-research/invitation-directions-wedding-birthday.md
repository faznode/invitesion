<!-- SUMMARY (first 7 lines — greppable) -->
# Digital invitation studies — weddings and birthdays
> WHAT: Eight wedding and eight birthday concepts, comparison matrices, field compatibility and a proposed shortlist.
> STATUS: Historical research. Each implementation still needs visual testing, a prototype and asset rights.
> OWNER: Oracle / Design Research
> DEPS: app/(customer)/dashboard/invitations/[id]/edit/editor.tsx
> UPDATED: 2026-12-11 (English edition of the 2026-07-18 study)

## 1. Purpose and evidence limits

This is **creative research**, not a final design or an instruction to imitate competitors. The concepts combine original compositions, palette roles and motifs. Learn from broad categories, interactions and typography. Do not copy layouts, words, illustrations, photographs or other assets. The original pink, light Vienne marketing brief did not dictate the appearance of a guest invitation. These English concept titles are not changes to product or template IDs.

The study examined the local editor, used exactly five `web_search` queries and attempted `web_extract` on five URLs. Extraction failed because only search was available. Evidence comes from result metadata, snippets and actual addresses, not a full visual review. Test the proposals before use.

### Asset requirements
- **NF — no-photo feasible:** complete without pictures, with an optional upload.
- **PF — photo-forward:** depends on the quality of the customer’s photographs.
- **CI — custom illustration:** needs an original illustration kit or suitable licensed materials.

## 2. Vienne compatibility in the July snapshot

Historical source path: `/root/.hermes/profiles/operator/projects/invitation-platform/app/(customer)/dashboard/invitations/[id]/edit/editor.tsx`.

### Fields and modules reported at the time
- **Wedding:** `couple` (bride/groom: fullName, nickName, parents, order, Instagram, photoUrl); `theme` (templateId, paletteId, cover image/headline, editable only with the add-on); array `events` (title, venueName, startAt, mapUrl); music; greetings; gift/accounts; RSVP (enabled, deadline, maxGuests); gallery/media; guestbook; streaming; story/items (title/body); Instagram Story (hashtag/filter); quote; WhatsApp template.
- **Birthday:** `birthdayPerson` (fullName, nickName, birthDate, age, parents, Instagram, photoUrl), message; events; quote; music; greetings; gallery; RSVP; guestbook; streaming; WhatsApp. **Story, Instagram Story and gifts were hidden.**
- Galleries followed upload order. The cover supported one `imageUrl` and headline. The editor did not expose a full address, end time, dress code or explicit time zone.
- Music supported autoplay but browsers could block it. Offer explicit controls and make the invitation work without sound.

### Implications for the proposals
1. Map each concept to **cover → profile → quote or message → events → optional media → RSVP → wishes and guestbook → map, stream or music → closing**.
2. Wedding layouts may include `story`, gifts and Instagram Story. Birthday layouts must not depend on them.
3. Dress code, FAQ, menu, birthday registry, countdown and party theme lacked dedicated controls. Use approved headline, message or quote text if appropriate, or record a future schema need. Never invent details.
4. NF needs fallbacks for missing `photoUrl`, cover and gallery. PF needs crop and focal point checks. The editor did not yet store focal points or alt text.
5. The proposal favors one renderer with tokens and variants over 16 pages. Birthday layouts should be distinct from weddings.

---

# 3. Wedding — eight directions

## W1 — **Twilight Archive** `[PF]`
- **Audience:** An intimate documentary for city couples with candid or cinematic portraits.
- **Visual language:** Analog photo book with editorial captions, fine grain, frame numbers and open space rather than a busy scrapbook.
- **Palette roles:** Warm paper canvas, charcoal type, umber actions, muted amber highlights and fog-gray dividers.
- **Typography:** **Fraunces** display and **Manrope** UI and body, both Google Fonts/OFL. Provide system fallbacks.
- **Composition:** Alternate full-width photographs with narrow text spreads. Align captions and metadata to a contact-sheet grid.
- **Sequence:** Cover → couple → quote → event cards → story chapters → gallery contact sheet → RSVP → gifts and stream → guestbook → closing frame.
- **Opening:** One adaptable image, names in a safe area and the date as a timestamp. No entry gate.
- **Motif:** Candids, controlled blur and faint CSS grain. No proprietary film presets.
- **Motion:** Crossfade on entry, no scroll scrubbing, static grain and opt-in music. Honor `prefers-reduced-motion`.
- **Mobile:** 75–90svh opening, responsive `object-position` initially centered, two-column sheet and persistent RSVP only after details.
- **Risks:** Check face crops, contrast, grain and captions. Use a scrim, body text ≥16 px, alt text and a name fallback.
- **Checklist:** One main image at 4:5 and 16:9, 8–16 consistent photos, WebP or AVIF thumbnails, optional SVG monogram, model and photographer rights, focal checks and gradient fallback.
- **References:** [editorial wedding example](https://www.thedigitalyes.com/blog/ejemplos-invitaciones-boda-digitales) · [Bliss & Bone example](https://maggieanddanny.net/) · [Awwwards](https://www.awwwards.com/).

## W2 — **Written Vows** `[NF]`
- **Audience:** Quiet and literary, for couples with few photos who want to lead with words.
- **Visual language:** Contemporary poetry book with folios, marginal notes, drop caps and fine rules.
- **Palette roles:** ivory canvas, ink navy, vermilion accent, parchment panel, graphite muted text.
- **Typography:** **Cormorant Garamond** + **Source Sans 3** (Google Fonts/OFL).
- **Composition:** Narrow reading column and running header. Treat names as display type, not decorative script.
- **Sequence:** Title page → profile → quote → event contents → story chapters → reply-card RSVP → gifts → guestbook and colophon.
- **Opening:** Photo-free title page with headline, names, date, rule and typeset monogram.
- **Motif:** Punctuation, chapter numbers and ligatures instead of illustrations.
- **Motion:** Simple page markers and reading progress without simulated page turns.
- **Mobile:** One column of 38–65 characters per line. Move margin notes inline and stack event cards.
- **Risks:** Avoid hairline serifs, long italics and justified text. Use weights ≥400 and left-aligned body text.
- **Checklist:** Licensed font subsets, type scale, SVG or CSS rules, three fallback covers, text-length tests and relevant Indonesian or Arabic glyph checks.
- **References:** [Cormorant—Google Fonts](https://fonts.google.com/specimen/Cormorant) · [Typewolf Google Fonts](https://www.typewolf.com/google-fonts) · [Paperless Post](https://www.paperlesspost.com/).

## W3 — **Tropical Pavilion** `[CI]`
- **Audience:** Warm modern local character for garden or destination weddings without stock watercolor flowers.
- **Visual language:** Pavilion architecture, lattice shadows, geometric tropical plants and open space.
- **Palette roles:** limestone base, leaf deep, terracotta action, sunlight yellow accent, pool blue micro-accent.
- **Typography:** **Newsreader** + **DM Sans** (Google Fonts/OFL).
- **Composition:** Frame sections with abstract arches. Keep shadows in empty areas and treat event cards like venue signs.
- **Sequence:** portal hero → couple → quote → schedule/venue → story path → illustrated gallery frames → RSVP → gift/stream → wishes.
- **Opening:** Original pavilion silhouette around centered names. The portrait inside the arch is optional.
- **Motif:** Six to ten original botanical vectors such as banana, palm and heliconia plus lattice motifs. Don’t imitate an existing suite.
- **Motion:** Limit parallax to 4–8 px and drift shadows slowly. Keep reduced-motion mode static.
- **Mobile:** Simplify the portal, clear decorations from type, use a full-width map action and defer illustrations.
- **Risks:** No color-only statuses, busy leaves behind text or heavy SVGs. Pair RSVP icons with labels.
- **Checklist:** Layered master SVG, three crop densities, poster, contrast map, compression, illustrator contract or license and optional photo mask.
- **References:** [Greenvelope](https://www.greenvelope.com/) · [Greetings Island wedding](https://www.greetingsisland.com/invitations/wedding) · [Paperless Post](https://www.paperlesspost.com/).

## W4 — **Ceremonial Axis** `[NF]`
- **Audience:** Formal and cross-cultural, for extended families with a ceremony and reception.
- **Visual language:** Axial symmetry, abstract seal and generous space. Use proportion rather than fake gold effects.
- **Palette roles:** bone, ceremonial black, oxblood action, antique-gold accent (flat color), stone separators.
- **Typography:** **Bodoni Moda** and **Noto Sans** (Google Fonts/OFL). Noto offers broad glyph coverage.
- **Composition:** A continuous center line joins paired ceremony panels and light corner ornament.
- **Sequence:** Formal cover → couple and family → quote or prayer → paired ceremonies → protocol and maps → optional story → RSVP → gifts → guestbook.
- **Opening:** Initial-based crest, centered names and date. Never assume rights to traditional or sacred symbols.
- **Motif:** Original geometric engraving. Review the meaning and rights of any cultural motif.
- **Motion:** Draw the lines in 400–600 ms with a symmetric reveal. No confetti.
- **Mobile:** Keep the axis, stack labeled ceremonies in sequence and reduce ornament by 60%.
- **Risks:** Avoid long capitals, incorrect symbols and low-contrast gold. Use sentence case and reserve gold for decoration.
- **Checklist:** Monogram generator, corner SVG, glyph tests, one to three event examples, long prayer test and cultural review checklist.
- **References:** [Greenvelope](https://www.greenvelope.com/) · [Greetings Island wedding](https://www.greetingsisland.com/invitations/wedding) · [Paperless Post](https://www.paperlesspost.com/).

## W5 — **City After Rain** `[PF]`
- **Audience:** Nontraditional nighttime weddings in rooftop or industrial spaces.
- **Visual language:** wet asphalt reflection, panoramic crop, condensed labels, itinerary wayfinding.
- **Palette roles:** near-black canvas, cloud white text, electric cobalt action, sodium amber accent, steel gray surfaces.
- **Typography:** **Oswald** + **Inter** (Google Fonts/OFL).
- **Composition:** Horizontal bands with coordinate motifs, events as transit stops and tightly cropped panoramas.
- **Sequence:** night hero → couple credits → quote → itinerary → venue/maps → story “scenes” → gallery → RSVP → stream/gift → closing credits.
- **Opening:** Night skyline or venue, large condensed headline and solid scrim.
- **Motif:** Decorative route lines and points, never invented coordinates presented as real.
- **Motion:** light sweep subtle, itinerary line progress; no flashing/neon pulse.
- **Mobile:** Use a portrait alternative and vertical route. Maintain high contrast and light form fields.
- **Risks:** Avoid neon halos, thin type on black, noisy images and disorienting motion. Limit glow and offer reduced motion.
- **Checklist:** hero night 4:5; noise cleanup; route SVG; dark form states; image scrim presets; favicon/OG crop.
- **References:** [digital wedding example](https://www.thedigitalyes.com/blog/ejemplos-invitaciones-boda-digitales) · [Awwwards](https://www.awwwards.com/) · [Bliss & Bone example](https://maggieanddanny.net/).

## W6 — **Bauhaus for Two** `[NF]`
- **Audience:** Playful small weddings for art and design enthusiasts.
- **Visual language:** Basic shapes, modular grid, giant initials and asymmetry without romantic clichés.
- **Palette roles:** warm white, black text, primary red action, cobalt panel, butter yellow accent.
- **Typography:** **Space Grotesk** + **IBM Plex Mono** (Google Fonts/OFL).
- **Composition:** Give each section its own arrangement on a 12-column grid while keeping the DOM order linear.
- **Sequence:** typographic hero → couple cards → event grid → quote poster → story timeline → RSVP form → gift/utilities → guestbook.
- **Opening:** Build initials from CSS circles and rectangles and enlarge the date.
- **Motif:** Original CSS or SVG shapes, arrows and numbers with optional square duotone portraits.
- **Motion:** Brief snaps and translations. Never require dragging to get key details.
- **Mobile:** Four columns without overlap. Mark shapes `aria-hidden` and keep action labels.
- **Risks:** Check DOM order against keyboard and screen reader behavior, limit bright combinations and reserve monospace for metadata.
- **Checklist:** token grid; shape library; contrast combinations; DOM-order test; long-name stress; reduced-motion states.
- **References:** [Awwwards](https://www.awwwards.com/) · [Space Grotesk files/info](https://gwfh.mranftl.com/fonts/space-grotesk?subsets=latin) · [Typewolf Google Fonts](https://www.typewolf.com/google-fonts).

## W7 — **Herbarium Dew** `[CI]`
- **Audience:** Delicate daytime garden treatment for couples who prefer illustration to photographs.
- **Visual language:** Botanical specimens, museum labels, pressed leaf silhouettes and faint paper texture.
- **Palette roles:** mist cream, botanical ink, sage panel, berry action, clay accent.
- **Typography:** **Lora** + **Work Sans** (Google Fonts/OFL).
- **Composition:** Collect a plant per chapter. Decorative Latin-style labels must be accurate if naming a species.
- **Sequence:** Herbarium cover → couple → blessing → event specimens → story leaves → optional gallery → RSVP label → gift → guestbook.
- **Opening:** A single original stem wraps around the names with generous clear space.
- **Motif:** Use original scans or vectors. Check rights before using museum scans.
- **Motion:** Fade in droplets and reveal specimens without continuously falling leaves.
- **Mobile:** One specimen per screen area, reduced texture and no foliage over content.
- **Risks:** Check sage contrast and species symbolism. Mark decoration `aria-hidden` so screen readers skip it.
- **Checklist:** Eight plant assets, rights record, texture tile, edge crops, alt text policy, print and social adaptations.
- **References:** [Greenvelope](https://www.greenvelope.com/) · [Greetings Island wedding](https://www.greetingsisland.com/invitations/wedding) · [Canva invitation maker](https://www.canva.com/create/email-invitations/).

## W8 — **Tides of Promise** `[NF]`
- **Audience:** Spare coastal treatment for beach or destination weddings, reflective and inclusive.
- **Visual language:** Contours, abstract tide charts, horizon bands and open typography without seashell clichés.
- **Palette roles:** salt white, deep ocean text, sea-glass panel, coral action, sand neutral.
- **Typography:** **DM Serif Display** and **Atkinson Hyperlegible** (free/OFL), the latter for readability.
- **Composition:** Connect sections along the horizon and step the timeline like a tide chart.
- **Sequence:** horizon hero → pair profile → quote → event tide chart → travel/map → story → RSVP → streaming/gift → wishes.
- **Opening:** Slow gradient and contour SVG, no photo required.
- **Motif:** Original abstract contours, not navigational data. Optional venue photos.
- **Motion:** Minimal drift. Static for reduced motion or data saving.
- **Mobile:** Turn the horizon into a vertical guide. Show the time zone with `startAt` and provide an explicit map link.
- **Risks:** Check contrast, gradient banding and timeline clarity. Give plain-text dates and times with a solid fallback.
- **Checklist:** contour SVG; gradient fallbacks; 1–3 event states; timezone formatting QA; low-end device test.
- **References:** [Paperless Post](https://www.paperlesspost.com/) · [Greenvelope](https://www.greenvelope.com/) · [digital wedding examples](https://www.thedigitalyes.com/blog/ejemplos-invitaciones-boda-digitales).

### Wedding comparison

| ID | Assets | Metaphor | Grid | Opening | Emphasis | Mood | Production risk |
|---|---|---|---|---|---|---|---|
| W1 | PF | photobook | editorial mixed | candid photo | imagery | intimate | medium |
| W2 | NF | poetry book | narrow column | typography | copy | quiet | low |
| W3 | CI | tropical pavilion | framed portal | illustration/photo | botanical | warm | high |
| W4 | NF | ceremony axis | strict symmetric | crest/type | ritual structure | formal | low-medium |
| W5 | PF | night itinerary | horizontal bands | city photo | cinematic | intense | medium-high |
| W6 | NF | Bauhaus poster | asymmetric modular | geometry | type/shape | playful | medium |
| W7 | CI | herbarium | specimen chapters | botanical | illustration | gentle | high |
| W8 | NF | tide/horizon | flowing guide | abstract SVG | atmosphere | airy | medium |

---

# 4. Birthday — eight directions

## B1 — **Another Orbit** `[CI]`
- **Audience:** Playful science for ages 5–12 and adult space fans, without franchise characters.
- **Visual language:** Original mission patch, orbits and abstract stars. Age becomes the mission number.
- **Palette roles:** midnight canvas, off-white text, ultraviolet panel, comet orange action, cyan accent.
- **Typography:** **Space Grotesk** + **Atkinson Hyperlegible** (free/OFL).
- **Composition:** Arrange sections around a common spine with details in a mission control panel.
- **Sequence:** launch hero → celebrant profile/message → event mission → map/stream → gallery log → RSVP crew manifest → wishes → landing.
- **Opening:** Original planet and large age. Optional portrait in a spacecraft window.
- **Motif:** Original planets, trajectories and badges. No unlicensed agency marks or film characters.
- **Motion:** At most one slow revolution over more than 20 seconds. Limit twinkling and offer a static version.
- **Mobile:** Simplify decorative orbits. Keep one information column and buttons at least 44 px across.
- **Risks:** Avoid illegible panels and rapid flashes, never more than three per second. Protect child privacy and require parental consent.
- **Checklist:** planet SVG kit; badge generator age/name; dark contrast states; portrait fallback; parental rights check; OG art.
- **References:** [Canva party invitations](https://www.canva.com/create/cards/party-invitations/) · [Evite](https://www.evite.com/) · [Paperless Post](https://www.paperlesspost.com/).

## B2 — **Modular Confetti Club** `[NF]`
- **Audience:** Cheerful, quick to personalize and suitable for many ages. An initial broad-audience candidate.
- **Visual language:** Large modules, confetti punctuation and sticker labels rather than a wedding scrapbook.
- **Palette roles:** clean cream, dark plum text, raspberry action, tangerine highlight, mint/sky supporting blocks.
- **Typography:** **Fredoka** + **Nunito Sans** (Google Fonts/OFL).
- **Composition:** Stack blocks by function with age rather than a photograph as the anchor.
- **Sequence:** age/name hero → message → when/where blocks → RSVP → gallery optional → music/stream → wishes.
- **Opening:** Oversized age, CSS or SVG confetti and a short headline.
- **Motif:** Twelve original recolorable shapes.
- **Motion:** One burst after loading or interaction. No loop. Provide press feedback.
- **Mobile:** Alternate full-width and inset blocks, with RSVP immediately after details.
- **Risks:** Avoid competing colors or making confetti look interactive. Use one action color and mark decoration `aria-hidden`.
- **Checklist:** Confetti SVG, six palettes, long name and age tests, empty-photo state, reduced motion and color vision checks.
- **References:** [Evite](https://www.evite.com/) · [Canva party invitations](https://www.canva.com/create/cards/party-invitations/) · [Paperless Post](https://www.paperlesspost.com/).

## B3 — **Looking Back** `[PF]`
- **Audience:** Milestones such as 18, 30, 40, 50 and 60, for families and friends with photographs.
- **Visual language:** Decade timeline, date stamps, captions and era accents without imitating a magazine or brand.
- **Palette roles:** photo-paper base, espresso text, decade-specific accent, red date stamp action, faded gray.
- **Typography:** **Libre Baskerville** + **Libre Franklin** (Google Fonts/OFL).
- **Composition:** Use a single timeline from birthDate to the event, following gallery upload order.
- **Sequence:** current portrait hero → profile/message → milestones gallery → party details → map → RSVP → wishes.
- **Opening:** Then and now or a current portrait. Do not fabricate old photographs.
- **Motif:** CSS date stamps and photo corners. No aging effects that obscure faces.
- **Motion:** Reveal photos and captions. An accessible comparison slider is optional.
- **Mobile:** Keep a single line, stable aspect ratios and captions visible without hover.
- **Risks:** Get consent for family images. Upload order is not a verified chronology. Manual ordering is a future need. Keep text legible.
- **Checklist:** 1 current portrait; 8–20 archive photos; rights/consent; scans cleaned; caption/alt backlog; crop QA; compression.
- **References:** [Paperless Post](https://www.paperlesspost.com/) · [Canva party invitations](https://www.canva.com/create/cards/party-invitations/) · [Evite](https://www.evite.com/).

## B4 — **Pixel Level Up** `[CI]`
- **Audience:** Energetic, original game theme for children, teenagers and adults.
- **Visual language:** Custom pixel icons, level map, statistics and 8-bit edges with modern reading type.
- **Palette roles:** deep navy, near-white text, lime action, magenta accent, cyan panels.
- **Typography:** **Pixelify Sans** (display) + **Inter** (body/UI), Google Fonts/OFL.
- **Composition:** Treat details as the next level, the RSVP as a roster and progress as decorative.
- **Sequence:** “Level [age]” hero → player profile/message → quest details → map → RSVP roster → gallery achievements → guestbook high scores.
- **Opening:** Original avatar or monogram sprite. Optional portrait frame, no required face filter.
- **Motif:** Original cake, controller and star icons. No trademarked sprites or sound effects.
- **Motion:** Four to six frames on action, opt-in audio and a static first frame for reduced motion.
- **Mobile:** Crisp pixel edges, non-pixel body type and native readable forms.
- **Risks:** Use pixel type only for headings, avoid rapid flashes and use original assets.
- **Checklist:** Original sprite sheet, icon rights, nearest-neighbor export, optional sound license, form contrast and frame-rate tests on basic devices.
- **References:** [Canva party invitations](https://www.canva.com/create/cards/party-invitations/) · [Evite](https://www.evite.com/) · [Awwwards](https://www.awwwards.com/).

## B5 — **Monochrome Dinner** `[NF]`
- **Audience:** Refined adult milestone dinner or cocktails.
- **Visual language:** Menu card, reservation ledger, oversized number and fine rules without bridal flowers or type.
- **Palette roles:** warm white, carbon text, burgundy action, champagne beige panel, olive micro-accent.
- **Typography:** **Instrument Serif** and **Instrument Sans** (free/OFL). Verify distribution files before packaging.
- **Composition:** Compose a fixed menu with details as a reservation and the age as a cropped numeral.
- **Sequence:** numeral hero → host message → dinner details/dress note (message fallback) → map → RSVP reservation → music → gallery optional → guestbook toast.
- **Opening:** Age and name without a photo or couple framing.
- **Motif:** rule, table number, small star; no floral crest.
- **Motion:** Draw an underline and count once without delaying the reader.
- **Mobile:** One-column menu, RSVP near the details and high-contrast buttons.
- **Risks:** Avoid thin type and ambiguous host labels. Dress code lacked a field; use message or quote until supported.
- **Checklist:** numeral range 1–100; menu rule kit; long venue test; formal palette contrast; no-photo OG cover.
- **References:** [Paperless Post](https://www.paperlesspost.com/) · [Greenvelope](https://www.greenvelope.com/) · [Typewolf Google Fonts](https://www.typewolf.com/google-fonts).

## B6 — **Miniature Garden** `[CI]`
- **Audience:** Playful, gender-neutral, parent-led invitation for ages 1–7.
- **Visual language:** miniature garden world, friendly non-franchise creatures, cut-paper depth, rounded labels.
- **Palette roles:** oat base, forest text, tomato action, marigold highlight, pond blue/lilac supports.
- **Typography:** **Baloo 2** + **Noto Sans** (Google Fonts/OFL).
- **Composition:** Explore garden zones with sections as clearings rather than a floral wedding page.
- **Sequence:** illustrated welcome → child profile/parents/message → party clearing → map → RSVP → gallery optional → wishes.
- **Opening:** Name, age and three to five original characters. Optional photo in a flower frame.
- **Motif:** Original snails, beetles, mushrooms and leaves. No gender stereotypes or licensed characters without permission.
- **Motion:** One creature may peek out per section on scroll. No automatic sound.
- **Mobile:** Trim decorative layers, enlarge targets and keep sections brief for busy parents.
- **Risks:** Avoid clutter and childlike handwriting in the body. Use Noto Sans, parental consent and an illustrated fallback.
- **Checklist:** character bible; 10 poses; layered SVG/WebP; responsive crop; parental consent; alt policy; asset budget.
- **References:** [Canva party invitations](https://www.canva.com/create/cards/party-invitations/) · [Greetings Island wedding/template ecosystem](https://www.greetingsisland.com/invitations/wedding) · [Paperless Post](https://www.paperlesspost.com/).

## B7 — **Birthday Tour Poster** `[PF]`
- **Audience:** Bold house parties and live music for teenagers through adults in their forties.
- **Visual language:** Original gig art with halftone portrait, lineup type and ticket stubs.
- **Palette roles:** ink black, paper white, acid yellow action, hot red accent, violet secondary.
- **Typography:** **Archivo Black** + **Archivo** (Google Fonts/OFL).
- **Composition:** Give date and venue top billing, style the celebrant as headliner and group actions at a ticket booth.
- **Sequence:** tour-poster hero → message → date/venue “show info” → map/stream → RSVP guest list → gallery backstage → music control → wishes.
- **Opening:** High-contrast portrait cutout or duotone with name. Requires a suitable photo.
- **Motif:** Original torn edges, halftones and ticket numbers. Get permission for venue and band logos.
- **Motion:** Short pausable marquee and settling layers, never constant jitter.
- **Mobile:** Reorder the billing, protect faces, offer pause and say “RSVP” rather than just “tickets”.
- **Risks:** Avoid flashing, distressed body text and ticket language that implies a charge. Keep labels explicit.
- **Checklist:** portrait cutout; duotone presets; halftone export; venue/logo permissions; motion pause; long-lineup test.
- **References:** [Awwwards](https://www.awwwards.com/) · [Canva party invitations](https://www.canva.com/create/cards/party-invitations/) · [Paperless Post](https://www.paperlesspost.com/).

## B8 — **Riso Picnic** `[NF]`
- **Audience:** Modern handmade style for casual outdoor events, young adults and families.
- **Visual language:** risograph misregistration, picnic map doodles, paper-cut blocks, two/three-ink aesthetic.
- **Palette roles:** recycled cream, navy text, tomato action, grass green, fluorescent peach accent.
- **Typography:** **Bricolage Grotesque** + **Source Sans 3** (Google Fonts/OFL).
- **Composition:** Asymmetric printed panels and a foldout-style location section with linear DOM order.
- **Sequence:** riso poster hero → birthday message → picnic details → illustrated location cues + Maps CTA → RSVP → gallery optional → wishes.
- **Opening:** Type and picnic objects, no photograph. Stamp the age in a circle.
- **Motif:** Original blanket grid, fruit, cup and kite drawings. No unlicensed clip art.
- **Motion:** registration layers align once; doodle wiggle on button hover/focus only.
- **Mobile:** Keep all content visible despite folds. Retain a text map link distinct from decoration and keep texture light.
- **Risks:** Limit simulated print misalignment to decoration. Use solid ink, distinguish doodles from directions and check bright color contrast.
- **Checklist:** Ten SVG drawings, three ink separations, seamless texture, no-photo fallback, print checks, map disclaimer and compression.
- **References:** [Canva party invitations](https://www.canva.com/create/cards/party-invitations/) · [Evite](https://www.evite.com/) · [Typewolf Google Fonts](https://www.typewolf.com/google-fonts).

### Birthday comparison

| ID | Assets | Audience | Metaphor | Grid | Opening | Mood | Production risk |
|---|---|---|---|---|---|---|---|
| B1 | CI | kids/adult fan | space mission | orbital spine | illustrated planet | curious | high |
| B2 | NF | all ages | modular party kit | bento | giant age | cheerful | low |
| B3 | PF | milestones | life archive | timeline | current/archive photo | nostalgic | medium |
| B4 | CI | gamers | level/quest | game panels | sprite/avatar | kinetic | high |
| B5 | NF | adult dinner | menu/reservation | strict menu | numeral/type | refined | low |
| B6 | CI | toddler/kids | miniature garden | scenic zones | characters | whimsical | high |
| B7 | PF | teens/adults | concert tour | poster billing | portrait | loud | medium-high |
| B8 | NF | casual outdoor | riso picnic print | asymmetric print | type/doodles | handmade | medium |

## 5. Production groups across occasions

| Group | Concepts | Notes |
|---|---|---|
| **No photo needed (NF)** | W2, W4, W6, W8, B2, B5, B8 | Works with minimal data. Generate a social preview from permitted names, dates or ages. |
| **Photo-forward (PF)** | W1, W5, B3, B7 | Needs focal points, crops by ratio, consent, alt text, compression and an empty state. |
| **Custom illustration (CI)** | W3, W7, B1, B4, B6 | Distinctive but requires art direction, licenses, responsive assets and a larger budget. |

## 6. Three proposed starting points

### 1) **B2 Modular Confetti Club** — birthday first
A birthday-specific, photo-free concept that maps to `birthdayPerson`, events, RSVP, gallery, music and guestbook. It works with little data, supports multiple colors and has low production cost. **Proposed scope:** six palettes, large age, modular details, RSVP, wishes and a single optional confetti burst with reduced motion.

### 2) **W2 Written Vows** — wedding without photos
Typography carries the design without relying on photography or the old marketing palette. Chapters support long stories, two events and gifts. **Proposed scope:** title, event contents, story chapters, reply-card RSVP, gifts and guestbook. Check type scales and glyphs carefully.

### 3) **W1 Twilight Archive** — wedding with photos
A more photographic alternative to W2 using gallery upload order and story chapters. Search snippets suggested editorial approaches, not a layout to copy. **Proposed scope:** one opening image, contact sheet, story, events and RSVP. Defer parallax and cinematic introductions.

**Why not three weddings?** B2 tests whether birthdays can have their own structure. W2 and W1 exercise both photo modes before investing in illustration.

## 7. Design and accessibility constraints

- Target WCAG AA with at least **4.5:1 for normal text** and 3:1 for large text and essential graphics. Test actual token combinations.
- Match DOM order to reading order even in asymmetric desktop layouts. Use one `h1`, nested headings, a skip link and `main/nav/footer` landmarks.
- Use labeled actions such as “Confirm attendance” and “Open Google Maps”, not just icons.
- Targets at least 44×44 CSS px, visible focus, persistent field labels, errors not conveyed by color alone and a written reply deadline.
- Respect `prefers-reduced-motion`. Avoid flashes, scroll hijacking, entry gates and automatic sound. Music requires consent even with an `autoplay` field.
- Use `alt=""` for decorative imagery. Meaningful photographs need editable descriptions, a gap in this snapshot. Never invent personal details.
- Use `svh/dvh` with fallbacks, safe-area padding, body type ≥16 px and a scrim behind text on photographs.
- Defer media below the fold, preload only the opening and use responsive `srcset`. The historical proposal targeted about 1–1.5 MB on mobile. Current product gates take precedence.
- Support keyboard and screen reader replies. Never hide important details behind hover, carousels, dragging or animation.

## 8. Product and schema gaps reported in July

1. Cover, profile and gallery images lacked alt text and focal points, making PF crops risky.
2. Birthdays hid story, gifts and Instagram Story. B3 could rely on upload order but not captions or years per image.
3. Galleries lacked captions, crop, focal point, date and manual reordering.
4. Event controls lacked `endAt`, full address, time zone, dress, notes, virtual or hybrid mode and calendar downloads. The manual ISO `startAt` field invited mistakes.
5. RSVP controls for meals, access needs, household names, session choices, custom questions and attendance status were not visible in the editor.
6. Theme controls offered templateId, paletteId, a cover and headline but not density, type choice, texture kits, illustrations or image focus.
7. Age could disagree with birthDate. Derive or validate it and support hiding it.
8. Automatic music was unreliable and raised accessibility concerns. Provide an explicit playback state.
9. A locale existed but per-language and time-zone fields were not apparent. Check Arabic or Javanese glyphs before any future support.
10. Child photo consent, photographer rights and credits, moderation and retention controls were not apparent.
11. No-photo social preview generation was unconfirmed. NF needs a preview based on permitted names, dates or ages.
12. Proposed catalog metadata should describe `assetMode`, supported modules, ideal photo count and ratios, illustration pack, motion and fallback quality. Never promise a layout without the fields to support it.

## 9. Sources and limits

### Unique reference URLs (15)
1. https://www.paperlesspost.com/
2. https://www.greenvelope.com/
3. https://www.evite.com/
4. https://www.canva.com/create/email-invitations/
5. https://www.canva.com/create/cards/party-invitations/
6. https://www.greetingsisland.com/invitations/wedding
7. https://www.thedigitalyes.com/blog/ejemplos-invitaciones-boda-digitales
8. https://www.awwwards.com/
9. https://maggieanddanny.net/
10. https://www.typewolf.com/google-fonts
11. https://fonts.google.com/specimen/Cormorant
12. https://gwfh.mranftl.com/fonts/space-grotesk?subsets=latin
13. https://www.invitedrop.com/blog/digital-invitation-design-tips
14. https://www.utterlyprintable.com/help-and-support/uncategorised/rsvp-options-engagement-party-invitations-email-qr-code-or-website/
15. https://www.surveymonkey.com/learn/forms/rsvp-forms/

### Evidence notes
- Five searches covered wedding platforms, birthday platforms, editorial weddings and Awwwards, free typefaces, and accessibility and RSVP.
- Snippets supported broad observations about template editors, editorial and cinematic styles, Google Fonts, 4.5:1 contrast, attendance, accessibility and dietary needs. They did not constitute a complete interface audit.
- `web_extract` failed for Paperless Post, Greenvelope, The Digital Yes, Greetings Island and Canva because the backend was **search-only (DuckDuckGo/ddgs)**. No detailed inspection is claimed.
- Verify font and asset rights against the actual upstream files. Free and OFL labels are working recommendations, not legal advice.

## 10. Proposed checks for a later design phase

Before production, prepare 390 px wireframes for all concepts. Prototype W2/W1/B2 with empty, short and extreme content. Check contrast, keyboard and reduced motion at 360/390/430 px and on desktop. Ask five people to find the date, venue and RSVP in under ten seconds before settling artwork and tokens. Never import assets or wording from the reference links.
