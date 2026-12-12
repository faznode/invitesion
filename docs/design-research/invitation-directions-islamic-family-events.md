<!-- SUMMARY (first 7 lines — greppable) -->
# Art direction research for Islamic family events
> WHAT: 18 mobile-first directions for aqiqah, tasyakuran and khitanan.
> STATUS: Historical research, not an active catalog or permission to offer excluded categories.
> OWNER: Oracle
> DEPS: detail-config.ts, editor.tsx, design-agent.md, template-catalog.md
> GREP: aqiqah, tasyakuran, khitanan, archetype, visual, MVP, font
> UPDATED: 2026-12-11 (English edition of the 2026-07-18 study)

## How to use this study
These are **ideas, not templates to copy**. Each combines type, color, textile, nature or illustration references and layout principles. Respect, prayer, gratitude and calm matter more than default green and gold, domes, crescents or lanterns. Direction names below are English glosses, not changes to stored template names. Current exclusions and the owner’s design and quotation rules supersede these proposals.

**Media key:** `[TF]` no photograph, `[FP]` photograph, `[IC]` original illustration. All directions should work without a gallery, RSVP, gifts, music, streaming or guestbook.

### Shared constraints
- Start at 360–430 px. Give the name or purpose, date and “Open invitation” or “View location” without relying on hover. Use one main column and touch targets ≥44×44 px.
- Body type at least 16 px, line height 1.5. Target WCAG AA contrast of 4.5:1 for regular text and 3:1 for large text. Keep ornaments clear of text and event details out of images.
- Limit motion to 150–500 ms transforms and opacity. Avoid strong parallax, automatic sound, endless confetti and flashes. Respect `prefers-reduced-motion` and keep music controls visible.
- Only consider Arabic text with verified wording and provenance reviewed by family and experts. Use `lang="ar" dir="rtl"`, no manual breaks or meaningless decorative script. The original study proposed an adjacent Indonesian translation and **Amiri/Amiri Quran** (OFL, Arabic) separate from Latin type. Omit unavailable or unapproved quotations.
- Child photographs are optional. Obtain parental consent, avoid vulnerable or medical poses, crop safely, describe briefly and offer an illustration or monogram instead. Never rely on gendered colors.
- Credit regional inspiration. Never claim authenticity without evidence and permission or combine unrelated traditional symbols arbitrarily.

## Product compatibility in the July 18 snapshot
The requested `app/editor.tsx` did **not exist**. The actual editor was `app/(customer)/dashboard/invitations/[id]/edit/editor.tsx`; validation lived in `lib/invitation/detail-config.ts`.

| Area | Support at the time | Design implication |
|---|---|---|
| Type enum | `aqiqah`, `tasyakuran`, `khitanan` recognized | The proposal tagged directions by `occasion`. |
| Shared profile | `ceremonyProfile` superset | Select only fields that belong to `eventType`. |
| Aqiqah | `honoureeName`, `nameMeaning`, `gender`, `childOrder`, parents, birth date, place, weight and length, `photoUrl`, `prayer` | All six layouts could use these fields. `birthTime` lacked an editor control. |
| Tasyakuran | New home, promotion, graduation, new business, pilgrimage or other; title, host, achievement, photo and `ceremonyNote` | Change the opening and labels by reason. Do not default to a baby profile. |
| Khitanan | Name, nickname, age, school, parents, date, photo, prayer and recovery note | No medical imagery. `circumcisionDate` is distinct from the gathering in `events[]`. |
| Events | `events[]`: title, ISO start/end, venue, address, map URL and note. The editor offered title, start, venue and map. | Multiple events were possible. Address, end and notes needed additional controls. |
| Public modules | Quote, music, greetings, gift, RSVP, gallery, guestbook, streaming, WhatsApp | Aqiqah and khitanan hid story and Instagram Story. Tasyakuran also hid gifts. Theme editing required an add-on. |
| Terminology | All event cards used wedding-specific ceremony and reception hints | Use type-specific help before producing themes. |
| Earlier specification | `design-agent.md` grouped AQIQAH/TASYAKURAN and omitted explicit TASYAKURAN/KHITANAN intake values | Align proposed intake with supported types. |
| Renderer | No canonical visual or section order contract was found | Map existing fields in a template registry rather than adding design fields to content. |

---

# AQIQAH — six directions
Opening or invocation → baby profile → meaning of the name and prayer → **aqiqah gathering** → place → RSVP and wishes → optional gallery → family closing. Keep gifts optional and avoid promoting a cash envelope.

## A1. Dew on a Name `[TF][IC]` — **MVP**
- **Mood and audience:** Calm and intimate for families who prefer not to share a photo. Airy editorial layout, dew, young leaves and a birth card.
- **Palette roles:** paper `#FAF8F2`; ink `#25332D`; secondary sage `#9AAA91`; apricot CTA `#C96F4A`; decorative mist blue `#DDE8E8`.
- **Font:** Lora 600 + Nunito Sans 400/700 (Google Fonts, SIL OFL; Indonesian Latin). Amiri optional for Arabic (OFL; Arabic).
- **Layout:** A vertical stem links name, meaning, prayer and time. Set the name and its meaning on a botanical label without a photo.
- **Order:** Opening → name and meaning → birth facts → parents → prayer → time and location → RSVP and wishes → closing.
- **Art and motion:** Four to six original leaf and droplet SVGs without gender symbols. Fade dew in 300 ms and extend the progress line, or keep it static for reduced motion.
- **Mobile:** Birth facts in a 2×2 grid, uncut name meaning and persistent map link only after the opening.
- **Accessibility:** Use more than the line to show sequence. Don’t claim a specific plant is a religious prescription.
- **Assets:** Opening SVG, two dividers, six fact icons, AVIF paper texture, monogram fallback and 1200×630 social image.
- **Design references:** [Lora](https://fonts.google.com/specimen/Lora) · [Nunito Sans](https://fonts.google.com/specimen/Nunito+Sans) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## A2. Morning Album `[FP]` — **MVP**
- **Mood and audience:** Warm family documentary with one main photo, understated instant-film frames, date stamp and linen.
- **Palette:** oat `#F3EBDD` background; espresso `#3A2E29` text; terracotta `#B85C44` CTA; sky `#B9D5DF` info; white frame.
- **Font:** Fraunces + Atkinson Hyperlegible (OFL; Latin; the second face prioritizes legibility). Amiri for Arabic.
- **Layout:** Safe 4:5 crop with the name on a card below, never over the face.
- **Order:** Opening → photo and name → meaning and birth → parents’ prayer → event and map → gallery → RSVP and wishes → closing.
- **Art and motion:** Illustrated stamp and paper tape, one original portrait and optional gallery. Stagger frames by 200 ms without extreme rotation.
- **Mobile:** Inset the portrait to protect faces. Allow adjustable `object-position`.
- **Accessibility:** Describe the photo, not “image”. Omit measurements at the family’s request and never require a gallery.
- **Assets:** Two WebP or AVIF sizes, focal point, linen tile, tape SVG, photo fallbacks and social image.
- **References:** [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible) · [Amiri](https://fonts.google.com/specimen/Amiri) · [WCAG Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/)

## A3. Sky After Rain `[TF][IC]`
- **Mood and audience:** Gentle, poetic and gender-neutral. Layered paper clouds, abstract rainbow and tiny stars rather than generic mosque imagery.
- **Palette:** cloud `#F7F5EF`; dusk `#39445A`; cornflower `#718DB7`; coral `#D98573`; mustard `#C49A4A` for small accents.
- **Font:** DM Serif Display + DM Sans (OFL; Latin); Noto Naskh Arabic (OFL; Arabic) if needed.
- **Layout:** Name in an opening between clouds, event cards along the horizon.
- **Order:** Greeting → opening → name meaning → prayer → birth facts → parents → gathering and map → RSVP → wishes.
- **Art and motion:** Original paper art. Clouds move 6 px on load, never continuously.
- **Mobile:** Three cloud layers at most. Scale long names no smaller than 36 px.
- **Accessibility:** Avoid blue and pink gender coding. Stars must not look like letters.
- **Assets:** Five SVG layers, four icons, reduced-motion poster and social image.
- **References:** [Noto Naskh Arabic](https://fonts.google.com/specimen/Noto+Naskh+Arabic) · [WCAG animation](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) · [Amiri Quran](https://fonts.google.com/specimen/Amiri+Quran)

## A4. Little Archipelago Stamps `[TF][IC]`
- **Mood and audience:** Local craft across generations. Irregular ink and geometric stamps draw on Indonesian textile rhythms without reproducing sacred batik.
- **Palette:** cotton `#F5EBD8`; indigo `#243B53`; brick `#A64B3C`; turmeric `#C79A35`; soft black `#252525`.
- **Font:** Noto Serif + Noto Sans (OFL; broad Latin coverage); Noto Sans Arabic for Arabic.
- **Layout:** Name centered in an asymmetric stamp grid, birth facts as catalog labels.
- **Order:** Greeting → name and meaning → family → prayer → gathering → map → RSVP and wishes → motif credits.
- **Art and motion:** Eight custom stamps arranged with a repeatable seed, stamped once.
- **Mobile:** Use motifs in the 24 px margin rather than a complex border.
- **Accessibility:** Mark decoration `aria-hidden`. Do not claim a batik origin without permission and evidence. Avoid reserved mourning and court motifs.
- **Assets:** Stamp SVG, noise mask, pattern tile, icon set and provenance notes.
- **References:** [Google Arts & Culture—Batik](https://artsandculture.google.com/entity/indonesian-batik/m0h4j8) · [UNESCO Indonesian Batik](https://ich.unesco.org/en/RL/indonesian-batik-00170) · [Noto Serif](https://fonts.google.com/specimen/Noto+Serif)

## A5. Letter to Our Child `[TF]`
- **Mood and audience:** Respectful and personal. A letter with margin notes, fold marks and a typeset parental signature, not a required scan.
- **Palette:** ivory `#FFFDF7`; ink `#252A34`; plum `#68445F`; blush `#E8C9C3`; brass matte `#9A7A42`.
- **Font:** Cormorant Garamond + Source Sans 3 (OFL; Latin); Amiri only for Arabic quotations.
- **Layout:** Address the child by name, include a short approved prayer and set the details as a postscript.
- **Order:** Invocation → letter and prayer → name and meaning → birth facts → parents → invitation → map and RSVP → wishes.
- **Art and motion:** No photo. Custom pen strokes and CSS fold shadows. Reveal blocks rather than typing out text.
- **Mobile:** One column, 20 px margins and no justified Arabic.
- **Accessibility:** Never imply a family prayer is scripture. Identify its source or label it a family prayer.
- **Assets:** Paper texture, pen flourish SVG, divider, reviewed Arabic sample and social image.
- **References:** [Source Sans 3](https://fonts.google.com/specimen/Source+Sans+3) · [Amiri](https://fonts.google.com/specimen/Amiri) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## A6. Seven-Day Orbit `[IC]`
- **Mood and audience:** Modern geometry for urban families. Seven points, circular data labels and grotesque type.
- **Palette:** midnight `#172A3A`; pearl `#F5F1E8`; aqua `#4FA9A1`; persimmon `#E07A5F`; lemon `#E5C95A` for focus.
- **Font:** Space Grotesk + Noto Sans (OFL; Latin); Noto Sans Arabic for the proposed bilingual version.
- **Layout:** Center the name in the orbit and put event and map in a lower panel.
- **Order:** Opening → name meaning → birth and parents → prayer → schedule → RSVP → wishes and optional gallery.
- **Art and motion:** Custom orbit SVG. Dots settle once in ≤450 ms, never rotate indefinitely.
- **Mobile:** Crop the sides safely and keep all words in the DOM.
- **Accessibility:** Seven is a metaphor, not a prescribed date. Keep keyboard focus visible on dark backgrounds.
- **Assets:** Orbit SVG, circular icons, dark and light social images and poster.
- **References:** [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk) · [Noto Sans Arabic](https://fonts.google.com/specimen/Noto+Sans+Arabic) · [WCAG Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/)

---

# TASYAKURAN — six directions
Give thanks for the reason specified in `thanksgivingCategory`: new home, promotion, graduation, new business, Hajj or Umrah, or another reason. Opening → reason or achievement → host → program → location → RSVP and wishes → closing. Neither a baby profile nor cash gifts are defaults.

## T1. Room to Grow `[FP]` — **MVP**
- **Mood and audience:** Warm architectural housewarming with an abstract plan, light through a window and optional home or family photo.
- **Palette:** plaster `#EEE9DF`; charcoal `#303536`; olive `#69745C`; clay `#B76E52`; daylight `#F5C86A`.
- **Font:** Manrope + Lora (OFL; Latin); Amiri optional for Arabic.
- **Layout:** Frame the photo or color block in a window. Place the new address and date at its threshold.
- **Order:** Greeting → new home → host → gratitude → gathering → address and map → RSVP and wishes → rooms → closing.
- **Art and motion:** Original floor-plan lines and one sweep of light.
- **Mobile:** Copyable address. The map action must not cover content.
- **Accessibility:** Publish the address only with permission and avoid suggesting social status.
- **Assets:** Photo or window SVG fallback, floor-line pattern, five neutral facility icons, map card and social image.
- **References:** [Manrope](https://fonts.google.com/specimen/Manrope) · [Lora](https://fonts.google.com/specimen/Lora) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## T2. Achievement Ribbon `[TF][IC]` — **MVP**
- **Mood and audience:** Optimistic graduation or promotion. Modular paper strips, editorial baseline and abstract seal. Reserve caps and gowns for graduation.
- **Palette:** paper `#FAF7F0`; navy `#24324A`; raspberry `#A8485D`; amber `#D6A23C`; mint `#B8D8C0`.
- **Font:** Fraunces + IBM Plex Sans (OFL; broad Latin coverage); Noto Naskh Arabic optional.
- **Layout:** Set the achievement on a diagonal ribbon. Vary icon and wording by category.
- **Order:** Opening → achievement → host → gratitude → program → location → RSVP and wishes → closing.
- **Art and motion:** Original SVG ribbon unfolds in 350 ms.
- **Mobile:** Switch to a horizontal ribbon for long names rather than clipping.
- **Accessibility:** Label icons in text and avoid comparing guests’ achievements.
- **Assets:** Six category icons, ribbon variants, seal, paper texture and social image.
- **References:** [Fraunces](https://fonts.google.com/specimen/Fraunces) · [IBM Plex Sans](https://fonts.google.com/specimen/IBM+Plex+Sans) · [WCAG animation](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)

## T3. Homeward Trail `[TF][IC]` — **MVP**
- **Mood and audience:** Reflective homecoming from Hajj or Umrah. Journey line, abstract desert horizon and route stamp. No sacred-site wallpaper.
- **Palette:** sand `#E9DDC8`; date `#49382F`; indigo night `#283652`; copper `#A86E46`; oasis `#547B73`.
- **Font:** Noto Serif + Noto Sans (OFL); Amiri Quran only for verified Arabic quotations.
- **Layout:** Follow the journey to a grateful return, with the gathering schedule as the destination.
- **Order:** Invocation → return and host → gratitude → gathering → map → RSVP and wishes → closing.
- **Art and motion:** Draw the line once or show it complete for reduced motion.
- **Mobile:** Opening ≤75svh, Arabic at least 24 px.
- **Accessibility:** No verse fragments as decoration or claims about titles or worship. Confirm the family chose this occasion.
- **Assets:** Route SVG, horizon layers, verified Arabic text, icons and social image.
- **References:** [Amiri Quran](https://fonts.google.com/specimen/Amiri+Quran) · [Noto Serif](https://fonts.google.com/specimen/Noto+Serif) · [WCAG Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/)

## T4. First Market `[FP][IC]`
- **Mood and audience:** Friendly small-business opening. Packaging labels, stamps without prices, geometric awning and optional product photos.
- **Palette:** cream `#FFF3D6`; ink `#253238`; tomato `#D6533C`; teal `#2F7B77`; sunflower `#E5B83B`.
- **Font:** Archivo + Merriweather (OFL; Latin); Noto Sans Arabic optional.
- **Layout:** Show the business name as a label and make clear this is a thanksgiving, not a discount promotion.
- **Order:** Greeting → business and founder → gratitude → opening schedule → map → RSVP → product gallery → wishes.
- **Art and motion:** Custom stamps, awning and category icons. Reveal the awning once.
- **Mobile:** Prioritize directions and RSVP over shopping.
- **Accessibility:** Separate celebration from advertising. Use the real brand when one exists.
- **Assets:** Client logo or wordmark fallback, product crops, label kit, category icons and social image.
- **References:** [Archivo](https://fonts.google.com/specimen/Archivo) · [Merriweather](https://fonts.google.com/specimen/Merriweather) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## T5. Everyday Gratitude `[TF]`
- **Mood and audience:** Minimal small gathering for all ages. A desk calendar, handwritten notes, fine rules and open space.
- **Palette:** warm white `#FCFAF5`; graphite `#2D3033`; denim `#4E6680`; peach `#D88C72`; moss `#6C795E`.
- **Font:** Newsreader + Inter (OFL; Latin); Amiri optional.
- **Layout:** A large calendar date with the reason for gathering as the headline.
- **Order:** Opening → title and reason → host → message → schedule → location and map → RSVP and wishes → closing.
- **Art and motion:** No photo. CSS calendar rules with optional 250 ms page turn.
- **Mobile:** Use a semantic `<time>` element, not an image of the day and date.
- **Accessibility:** Allow neutral copy under “other”; never invent a reason.
- **Assets:** Calendar SVG, dividers, six category marks, date formatting rules and social image.
- **References:** [Newsreader](https://fonts.google.com/specimen/Newsreader) · [Inter](https://fonts.google.com/specimen/Inter) · [WCAG Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/)

## T6. Woven Light `[TF][IC]`
- **Mood and audience:** Formal without excess. A custom weave, panels of light and modern symmetry.
- **Palette:** pandan `#D9D2B6`; deep aubergine `#3C2A3A`; rattan `#B68B55`; coral dark `#9C514B`; cream `#F7F1E4`.
- **Font:** Libre Baskerville + Work Sans (OFL; Latin); Noto Sans Arabic if needed.
- **Layout:** Frame the title in a woven opening rather than a full border.
- **Order:** Greeting → title and category → host and achievement → gratitude → events → map → RSVP and wishes → closing.
- **Art and motion:** Original weave and a 400 ms change in light opacity.
- **Mobile:** Reduce the pattern to two strips.
- **Accessibility:** No unsupported claims of regional origin. Keep type off busy patterns.
- **Assets:** Two SVG densities, aperture mask, category icons, texture and social image.
- **References:** [Libre Baskerville](https://fonts.google.com/specimen/Libre+Baskerville) · [Work Sans](https://fonts.google.com/specimen/Work+Sans) · [UNESCO Indonesian Batik](https://ich.unesco.org/en/RL/indonesian-batik-00170)

---

# KHITANAN — six directions
Opening → child’s profile → prayer for health or recovery → **family gathering**, possibly on a different date from the procedure → location → RSVP and wishes → optional gallery → closing. Emphasize encouragement, family and celebration. **No anatomy, medical equipment, blood or jokes at the child’s expense.**

## K1. Courage Patch `[FP][IC]` — **MVP**
- **Mood and audience:** Supportive school-age concept, not a test of toughness. Collectible patches, abstract stars and optional portrait.
- **Palette:** cream `#FFF4DD`; navy `#203451`; orange `#E4773B`; aqua `#4FA9A5`; plum `#6A4868`.
- **Font:** Bricolage Grotesque + Nunito Sans (OFL; Latin); Noto Sans Arabic optional.
- **Layout:** A welcoming badge around the portrait with the name or nickname and a clear khitanan gathering label.
- **Order:** Greeting → child and family → prayer → optional procedure date → gathering → location → RSVP and wishes → gallery → closing.
- **Art and motion:** Original badges for prayer, health and joy. One entrance, no continuous confetti.
- **Mobile:** Labeled horizontal badge list and initials instead of a missing photo.
- **Accessibility:** Never mock fear or demand bravery. Respect school privacy.
- **Assets:** Eight badge SVGs, opening and fallback, patch texture, icons and social image.
- **References:** [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque) · [Nunito Sans](https://fonts.google.com/specimen/Nunito+Sans) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## K2. A Good Day in Panels `[IC]` — **MVP**
- **Mood and audience:** Light story for younger families. Comic panels, a speech bubble for the family prayer and soft halftone.
- **Palette:** paper `#FAF6E8`; black-blue `#24303D`; red-orange `#D95D45`; sky `#6DA7C5`; yellow `#E8C34F`.
- **Font:** Atkinson Hyperlegible + Lilita One (both OFL; Latin; Lilita display only); Noto Sans Arabic for Arabic.
- **Layout:** Three panels for name, prayer and time or place. No procedure story.
- **Order:** Cover → profile → prayer → event and map → RSVP → wishes → gallery.
- **Art and motion:** Original stylized character with family approval. Reveal panels on scroll.
- **Mobile:** One panel per screen in the same visual and DOM order.
- **Accessibility:** Keep speech bubbles as HTML text. No medical imagery or jokes about the child.
- **Assets:** Character sheet, six respectful expressions, speech bubbles, halftone tile and social image.
- **References:** [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible) · [Lilita One](https://fonts.google.com/specimen/Lilita+One) · [WCAG animation](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)

## K3. Kindness Expedition `[TF][IC]` — **MVP**
- **Mood and audience:** Gentle exploration with an imaginary map, family and prayer stops and abstract compass, never an invented religious symbol.
- **Palette:** parchment `#F1E2C2`; forest `#315A4A`; ocean `#356C85`; rust `#B85F42`; ink `#2B2E2C`.
- **Font:** Alegreya + Figtree (OFL; Latin); Amiri optional.
- **Layout:** Make the name the destination; use waypoints to introduce each section.
- **Order:** Opening → profile → prayer and recovery → schedule → real venue and directions → RSVP → wishes.
- **Art and motion:** Draw the route once. Never turn the medical procedure into a game.
- **Mobile:** Separate the decorative map from the real directions link.
- **Accessibility:** The expedition is a metaphor. No bravery scores. Mark the route `aria-hidden`.
- **Assets:** Map SVG, seven waypoint icons, compass, texture, reduced-motion poster and social image.
- **References:** [Alegreya](https://fonts.google.com/specimen/Alegreya) · [Figtree](https://fonts.google.com/specimen/Figtree) · [WCAG Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/)

## K4. Gentle Pixel Arcade `[TF][IC]`
- **Mood and audience:** A friendly game theme with a pixel grid, level card and original avatar. No aggressive or frightening imagery.
- **Palette:** midnight `#1F2440`; off-white `#F3F2EA`; electric cyan `#46B7C4`; mango `#F3AE45`; magenta muted `#B35C86`.
- **Font:** Pixelify Sans (display) + IBM Plex Sans (body), OFL Latin; Noto Sans Arabic if needed.
- **Layout:** Start screen with the name and date in the DOM.
- **Order:** Opening → player name and optional age → prayer → event quest → map → RSVP → messages.
- **Art and motion:** Stop the four-frame idle animation after two seconds at most.
- **Mobile:** Keep controls large and use a smooth sans serif for reading.
- **Accessibility:** No battle metaphors or flashing. Start with sound off.
- **Assets:** Sprite sheet, avatar variants, tile set, double-resolution icons, static poster and social image.
- **References:** [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) · [IBM Plex Sans](https://fonts.google.com/specimen/IBM+Plex+Sans) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## K5. Paper Kite `[FP][IC]`
- **Mood and audience:** Bright memories of outdoor play. Kite shapes, string dividers, sky collage and optional portrait.
- **Palette:** sky `#DCECF2`; cloud `#FFFDF4`; cobalt `#315D91`; coral `#D66B5D`; grass `#71915B`.
- **Font:** Baloo 2 (limited display use) + Source Sans 3 (body), OFL Latin; Amiri optional.
- **Layout:** The kite carries a photo or pattern. Its string leads to the timeline.
- **Order:** Greeting → profile → parents and prayer → event → map → RSVP and wishes → gallery.
- **Art and motion:** Sway once through two degrees, never loop. Static clouds for reduced motion.
- **Mobile:** Keep faces in safe crops and make sequence clear without the string.
- **Accessibility:** Do not assume a game is universal. Offer a character-free version for teenagers.
- **Assets:** Kite SVG variants, tail dividers, image crop, cloud set and social image.
- **References:** [Baloo 2](https://fonts.google.com/specimen/Baloo+2) · [Source Sans 3](https://fonts.google.com/specimen/Source+Sans+3) · [WCAG animation](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)

## K6. Young Monogram `[FP]`
- **Mood and audience:** Formal option for teenagers. Initials, clean sports editorial lines and optional age without competition.
- **Palette:** bone `#F3F0E8`; black `#20242A`; cobalt `#2E5D9F`; burgundy `#7D3945`; silver `#AEB4BA`.
- **Font:** Urbanist + Libre Baskerville (OFL; Latin); Noto Naskh Arabic optional.
- **Layout:** Pair monogram and portrait, prioritizing the full name and the khitanan gathering.
- **Order:** Opening → profile → family prayer → gathering → venue and map → RSVP → wishes and gallery → closing.
- **Art and motion:** Optional approved monochrome portrait, fine rules and a 250 ms masked monogram reveal.
- **Mobile:** Stack the halves. Never replace the written name with initials.
- **Accessibility:** Respect a child’s choice to omit age and school. No pressure about masculinity or photographs.
- **Assets:** Monogram generator, portrait crop and fallback, line kit and social image.
- **References:** [Urbanist](https://fonts.google.com/specimen/Urbanist) · [Libre Baskerville](https://fonts.google.com/specimen/Libre+Baskerville) · [WCAG Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/)

---

# Comparison matrix
| ID | Occasion | Tone | Visual device | Media | Main colors | Asset complexity | Catalog strength |
|---|---|---|---|---|---|---|---|
| A1 | Aqiqah | calm | editorial botany | TF+IC | sage/apricot | low | privacy and speed |
| A2 | Aqiqah | documentary | linen album | FP | oat/terracotta | medium | portrait focus |
| A3 | Aqiqah | poetic | paper sky | TF+IC | dusk/coral | high | gender neutrality |
| A4 | Aqiqah | local craft | geometric stamps | TF+IC | indigo/brick | medium | abstract regional influence |
| A5 | Aqiqah | intimate | editorial letter | TF | ivory/plum | low | text first |
| A6 | Aqiqah | urban | data orbit | IC | midnight/aqua | medium | modern dark palette |
| T1 | Tasyakuran | warm | architectural plan | FP | plaster/clay | medium | housewarming |
| T2 | Tasyakuran | optimistic | modular ribbons | TF+IC | navy/raspberry | medium | graduation or promotion |
| T3 | Tasyakuran | reflective | route and horizon | TF+IC | sand/indigo | medium | Hajj or Umrah |
| T4 | Tasyakuran | friendly | market label | FP+IC | cream/tomato | high | new business |
| T5 | Tasyakuran | minimal | calendar | TF | white/denim | low | general use |
| T6 | Tasyakuran | formal and cultural | abstract weave | TF+IC | pandan/aubergine | medium | extended family |
| K1 | Khitanan | supportive | fabric patch | FP+IC | navy/orange | medium | school age |
| K2 | Khitanan | playful | comic panels | IC | paper/red/sky | high | distinct character |
| K3 | Khitanan | adventurous | map and waypoints | TF+IC | forest/ocean | medium | no photo |
| K4 | Khitanan | digital | pixel interface | TF+IC | midnight/cyan | high | young gamers |
| K5 | Khitanan | nostalgic | kite and sky | FP+IC | sky/cobalt | medium | outdoor play |
| K6 | Khitanan | young adult | editorial monogram | FP | bone/cobalt | low | formal or teenage |

## Three proposed starting points per type
| Type | Shortlist | Reason | Risk to check |
|---|---|---|---|
| Aqiqah | **A1 Dew on a Name** | Light SVG, no photo requirement, dedicated name meaning and prayer | Arabic rendering and sage contrast |
|  | **A2 Morning Album** | Uses `photoUrl` and the gallery for an intimate portrait | Consent and focal crop |
|  | **A4 Little Archipelago Stamps** | Local character without generic mosque imagery | Motif provenance |
| Tasyakuran | **T1 Room to Grow** | Clear housewarming sequence | Address privacy |
|  | **T2 Achievement Ribbon** | Shared promotion and graduation system | Distinct icons and wording |
|  | **T3 Homeward Trail** | Respectful pilgrimage homecoming | Verify Arabic quotations |
| Khitanan | **K1 Courage Patch** | Modular and welcoming with optional portrait | No shaming or demands for toughness |
|  | **K2 A Good Day in Panels** | Strong visual distinction | Higher illustration cost |
|  | **K3 Kindness Expedition** | Works without a photo and reads naturally on mobile | No scoring of the procedure |

## Compatibility proposals from July
1. Store `occasion`, `style`, `color_palette`, `color_hex`, preview and design tokens in a template registry. Read content from `ceremonyProfile`, `events` and optional modules.
2. Keep `sectionOrder` in the template or renderer rather than a free-form customer field. Omit empty sections gracefully.
3. The proposed `photo | illustration | typographic` openings treat `ceremonyProfile.photoUrl` as optional and use `theme.cover.imageUrl` only if present.
4. The study requested controls for `birthTime`, address, end and notes, type-specific hints instead of wedding terminology, and focal crops before photo themes.
5. Reconcile the intake enum in `design-agent.md`. Distinguish tasyakuran and khitanan rather than relying on the older combined AQIQAH/TASYAKURAN group.
6. Self-host the right subsets from official font packages and retain licenses and attribution. A family name alone is not proof of rights.

# Sources and limits
## Primary and supporting references found
- W3C, **WCAG 2.2**: https://www.w3.org/TR/WCAG22/
- W3C, **How to Meet WCAG 2.2**: https://www.w3.org/WAI/WCAG22/quickref/
- W3C, **Animation from Interactions**: https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html
- Search examples included Google Fonts specimens for Amiri, Amiri Quran, Lora, Nunito and Nunito Sans. Other links accompany individual concepts. Check metadata there and retain the actual package licenses at implementation.
- UNESCO, **Indonesian Batik**: https://ich.unesco.org/en/RL/indonesian-batik-00170
- Google Arts & Culture, entry for **Indonesian Batik**: https://artsandculture.google.com/entity/indonesian-batik/m0h4j8

## Evidence limits and research gaps
- At most **5 `web_search`** calls. Aqiqah results included aggregators, Pinterest, TikTok and repeated golden mosque imagery, evidence of a familiar trope rather than designs to reproduce. Searches for khitanan and local motifs even confused the term with the Khitan people and do not establish cultural meaning.
- No user survey, selection analytics, family or religious interviews or usability tests. The shortlist is a hypothesis, not evidence of demand.
- Script coverage comes from Latin and Arabic family descriptions. Diacritics, ligatures, regional names, Pegon, Javanese and Sundanese scripts were not fully tested. No promise of regional script support.
- Sources inform typography, accessibility and respect for heritage. They do not establish national popularity. Review rights and local context separately.
- Tasyakuran varies. Birth, recovery, vows, marriage anniversaries, renovation, harvest and local terms lacked dedicated July categories. The fallback was `other`.
- This was a static code review. No renderer preview was tested in this study.

## Checks before any production use
- Have families and religious or language reviewers check terminology and prayers. Consult a local practitioner before attributing a motif.
- Test 360/390/430 px, 200% zoom, keyboard, screen reader, high contrast, reduced motion, slow networks, 40-character names, 200-character addresses and Arabic diacritics.
- Check with and without photos, quotes, gallery, gifts, RSVP, greetings, guestbook, music and streaming, and with one or multiple `events[]`.
- Document font, illustration and photo licenses, guardian consent, crop, alt text and fallbacks before publication.

**Total:** 18 concepts (six each for aqiqah, tasyakuran and khitanan), nine shortlisted (three per group) and 18 matrix rows.
