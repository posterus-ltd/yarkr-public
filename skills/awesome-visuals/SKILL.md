---
name: awesome-visuals
description: Make any visual look designed by a professional and still look right in ten years - web pages, landing pages, slides, posters, social cards, one-pagers, reports and diagrams. One direction chosen before any pixels, a grid with a single focal point, two typefaces on a fixed scale, tinted neutrals with one accent checked for contrast, spacing from one scale, then screenshots you actually look at, including a blurred "squint" copy. Use when asked for something beautiful, elegant, timeless, premium, clean, minimal or professional, to design or restyle a page, deck, poster or graphic, to pick a colour palette, fonts or layout, or when output looks generic, cluttered, templated or "AI-made".
---

# Awesome visuals

Timeless work is not decorated. It is a few decisions held everywhere: one direction, one grid, two typefaces, one
accent, one spacing scale. Things look amateur when every element gets its own decision, and they look dated when
they borrow this year's effect. So decide first, build second, and judge the result by looking at it.

```
1 brief ─▶ 2 direction ─▶ 3 tokens (colour, type, space) ─▶ 4 composition
        ─▶ 5 build + detail pass ─▶ 6 screenshot + squint ─▶ 7 remove
```

The skill applies to anything rendered from HTML/CSS or SVG (pages, slides, posters, cards, PDFs). The rules carry to
any other tool; only the scripts need a browser.

## 1. Write the brief in four lines

Ask for whatever is missing, then write it down before designing:

- **Viewer and setting**: who, on what, from how far (phone in hand, laptop, projector at 10 m, printed A4).
- **The one thing**: the single sentence, number or image the viewer must take away. Everything else is support.
- **Format**: exact size or sizes. Common ones are in [references/composition.md](references/composition.md#formats).
- **Mood in three adjectives**, plus anything given: brand colours, fonts, logo, photos. Given assets win over taste.

If the one thing can't be named, the design can't have a focal point. Settle that first.

## 2. Pick one direction and name it

Choose one row. State it to the user in a sentence ("editorial: serif headlines on warm paper, one vermilion accent")
and don't mix rows.

| Direction | Feels like | Type | Palette | Layout signature |
| --- | --- | --- | --- | --- |
| **Swiss** | precise, objective | one grotesque sans, two weights | white, black, one signal colour | strict grid, flush left, large numerals, hairlines |
| **Editorial** | considered, literary | serif display + sans text | warm paper, ink, one deep accent | wide margins, big headline, small caps labels |
| **Quiet luxury** | calm, expensive | light serif or thin sans, wide tracking on labels | bone, charcoal, a muted metal or oxblood | very large empty areas, small centred type, one image |
| **Warm modern** | friendly, human | soft geometric sans, one weight contrast | cream, deep green or terracotta | generous radius, big photos, relaxed asymmetry |
| **Dark technical** | focused, exact | sans + mono for data | near-black blue or graphite, one bright accent | dense but aligned, thin lines, tabular numbers |
| **Archival** | lasting, trustworthy | old-style serif throughout | off-white, sepia ink, one red | centred axis, rules, numbered sections |

Ready palettes for each row are in [references/palettes.md](references/palettes.md), font pairings in
[references/typography.md](references/typography.md).

## 3. Set the tokens before any layout

Every colour, size and gap in the build must come from this block. No raw values later.

```css
:root {
  /* colour: roles, not names */
  --bg: #F6F2EA;  --surface: #FFFDF8;  --ink: #1C1A17;  --muted: #6B655C;
  --line: #DDD5C7;  --accent: #B4411F;  --on-accent: #FFFDF8;
  /* type: two families, one scale (ratio 1.25 for text-heavy, 1.333–1.5 for posters and slides) */
  --display: "Newsreader", "Iowan Old Style", Georgia, serif;
  --text: "Inter", ui-sans-serif, system-ui, sans-serif;
  --t-1: 0.75rem; --t0: 1.0625rem; --t1: 1.3125rem; --t2: 1.75rem; --t3: 2.5rem; --t4: 3.75rem; --t5: 5.5rem;
  /* space: one scale, each step about 1.6× the last */
  --s1: 0.5rem; --s2: 1rem; --s3: 1.5rem; --s4: 2.5rem; --s5: 4rem; --s6: 6.5rem; --s7: 10rem;
  --radius: 2px;  /* pick 0, 2px or one soft value such as 12px, and use only that */
}
```

**Colour**

- Roles: `bg`, `surface`, `ink`, `muted`, `line`, `accent`, `on-accent`. That is the whole palette. A second accent
  needs a reason you can say out loud (e.g. success and danger in a UI).
- Neutrals are tinted towards the accent's temperature, never pure `#000` or `#fff`. Warm accent, warm greys.
- Area split about 60 / 30 / 10: background, ink and surfaces, accent. The accent appears once or twice per screen,
  on the thing that matters. If it is on everything it is no longer the accent.
- Check before building:

  ```bash
  node scripts/palette-check.mjs --bg '#F6F2EA' --ink '#1C1A17' --muted '#6B655C' --accent '#B4411F'
  ```

  It fails text pairs under 4.5:1, and warns on pure black or white, coloured "neutrals", loud surfaces and grey
  accents. Fix every FAIL; read every warning.

**Type**

- Two families at most, often one. Contrast comes from size and weight, not from more fonts.
- Seven sizes at most, each used for one job. Skip a step between neighbours in the hierarchy: a headline two steps
  above the text reads as timid.
- Body 16–19 px on screens, line height 1.45–1.6, 45–75 characters per line. Headlines line height 1.0–1.15 with
  tracking −0.01 to −0.03em. Small capital labels 11–13 px with tracking +0.08 to +0.14em.
- Two weights (regular and one bold or medium). Italic for emphasis in text, never bold and italic together.

**Space**

- Every margin, gap and padding is a step of the scale. Related things sit one or two steps apart, unrelated things
  four or more. Proximity is the grouping; boxes and lines are the fallback.
- Outer margins are bigger than you think: at least 5 % of the short side on screens, 8–10 % on posters and slides.

## 4. Compose on a grid, around one focal point

Sketch the layout as boxes in words or ASCII before writing markup. Rules, with the reasoning and diagrams in
[references/composition.md](references/composition.md):

- **One focal point per view.** It gets the largest size or the strongest contrast or the only colour. Then a second
  level, then everything else. Three levels, not seven.
- **A 12-column grid** (6 on tablets, 4 on phones) with one gutter. Every left edge sits on a column line. Count the
  distinct left edges on a screen; more than three or four means something is off the grid.
- **Flush left, ragged right** for anything longer than two lines. Centre only short, symmetric, ceremonial content
  (a title slide, a quote, an invitation) and then centre all of it.
- **Asymmetry with balance.** A heavy block on one side, held by empty space or a small dark element on the other.
  Place the focal point near a third or at the golden section (38 / 62), not dead centre and not in a corner.
- **Whitespace is an element.** Keep at least a third of each view empty. When something feels weak, add space around
  it before adding size, colour or a box.
- **Repeat and align.** Same thing, same treatment, everywhere. Cards in a row share height, padding and baseline.
- **Optical over mathematical.** Vertically centred content sits a little above centre. Round shapes and letters
  overshoot their box. Icons next to text align to the cap height, not the line box.

## 5. Build, then do the detail pass

Build the whole layout in tokens first, plain, then go through this list. This pass is where "fine" becomes
"professional":

- `text-wrap: balance` on headlines, `text-wrap: pretty` on paragraphs; no single word alone on a last line.
- Real typography: curly quotes ’ “ ”, en dash for ranges (3–5), × for dimensions, non-breaking space between a
  number and its unit. `font-variant-numeric: tabular-nums` in tables and anywhere digits change.
- Lines are 1 px in `--line`. Shadows, if any, are one soft shadow with low alpha tinted with the ink colour, used
  only on things that really float (menus, dialogs). Not on cards at rest.
- One corner radius. Nested radii: inner = outer − padding.
- Images: one treatment for all (same ratio, same crop logic, same grade). A single large image beats four small
  ones. No stock clichés (handshakes, light bulbs); if there is no good image, use type and space.
- Icons from one set, one stroke width, sized to the text beside them. Never emoji as icons.
- Charts and data: use the `dataviz` skill if present. Otherwise ink for axes and labels, the accent for the one
  series that is the point, muted for the rest.
- Motion, where the medium has it: 150–250 ms for small changes, 400–600 ms for entrances, ease-out, one property at
  a time, and nothing loops. Honour `prefers-reduced-motion`.
- Interactive states (hover, focus, active, disabled) exist and are visible; focus rings use the accent.

## 6. Look at it

Code that renders is not a design that works. After every meaningful change:

```bash
node scripts/shoot.mjs page.html shots                        # 1440×900, 768×1024, 390×844
node scripts/shoot.mjs poster.html shots --sizes 1080x1350    # fixed artboards: pass their own size
```

(Needs `npm i -D playwright && npx playwright install chromium`.) It saves each size plus a `-squint.png` copy in
grey and blurred, and prints the font families, sizes and text colours actually in use, with warnings when there are
more than 2 families, 7 sizes or 5 text colours, when running text is wider than 80 characters, or when the page
scrolls sideways.

Then **open every PNG** and answer, in this order:

1. **Squint copy:** what do you see first? It must be the one thing from the brief. Second? Is there a clear third
   level, or grey noise?
2. **Edges:** follow each left edge down the page. Do they line up? Is anything nearly aligned (off by a few pixels)?
3. **Gaps:** are the spaces between groups visibly larger than the spaces inside them?
4. **Colour:** cover the accent with a finger. Where it appears, is that the most important thing on the screen?
5. **Small size:** on the phone shot, is it designed for that width or just squeezed?

Fix what you find and shoot again. Two or three rounds is normal. For a fresh pair of eyes, hand the screenshots (not
the code) to a subagent and ask what it notices first and what looks off.

## 7. Remove

Before handing over, try deleting each of these and keep the deletion if nothing is lost: a border, a background
tint, a shadow, an icon, a divider, a second colour, a line of copy, a whole section. The best pass usually ends with
less on the page than the first build.

## What dates a design

Avoid these unless the user asks for them by name. Each one stamps a year on the work:

- purple-to-blue gradients, gradient text, glowing blobs behind the hero
- glass blur panels, neon on black, heavy drop shadows, 3D clay shapes
- everything in a rounded card with a border and a shadow, in a grid of three with an icon on top
- emoji as bullets or icons, pill badges above every headline
- one font at one weight for everything, centred paragraphs, text over busy photos
- five accent colours, rainbow charts, a different style per section

## Pitfalls

- **Skipping the direction.** Without step 2 every later choice is made alone and the result is the average of all
  websites. Name the direction even for a small job.
- **Fixing weakness with more.** A weak headline gets more space or a better line break, not a colour, a box and an
  icon.
- **Raw values creeping in.** A `margin: 18px` or a `#888` here and there is how consistency dies. Grep the file for
  hex codes and px values outside the token block before finishing.
- **Web fonts that don't load.** A missing font silently falls back and changes every measure. Check the `fonts` line
  that `shoot.mjs` prints; for offline or single-file output, inline the font or choose a system stack
  ([references/typography.md](references/typography.md#system-stacks)).
- **Brand given, brand ignored.** If the user supplies colours or fonts, they fill the token block as they are. Run
  the check and, if a pair fails, propose a darker or lighter step of the same hue; don't swap the brand out.
- **Judging from the code.** Every claim of "balanced" or "clean" must come from a screenshot you opened.
