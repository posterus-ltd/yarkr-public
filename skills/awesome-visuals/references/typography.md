# Typography

Type is most of any design. Get it right and the rest needs very little.

## Pairings by direction

All of these are open-licence families available from Google Fonts, so they can be self-hosted or inlined. Use the
user's brand fonts instead whenever they exist.

| Direction | Display | Text | Data / labels |
| --- | --- | --- | --- |
| Swiss | Inter (600) | Inter (400) | Inter with `tabular-nums` |
| Swiss, more character | Archivo or Hanken Grotesk | same family | IBM Plex Mono |
| Editorial | Newsreader or Fraunces | Inter or Source Sans 3 | same sans, small caps style labels |
| Editorial, all serif | Source Serif 4 (display optical size) | Source Serif 4 | Source Sans 3 |
| Quiet luxury | Cormorant Garamond (300–400, large only) | Hanken Grotesk or Work Sans | same sans, tracked capitals |
| Warm modern | DM Sans or Manrope (600) | same family (400) | same family |
| Dark technical | Geist or IBM Plex Sans | same family | Geist Mono, JetBrains Mono or IBM Plex Mono |
| Archival | EB Garamond or Libre Caslon Text | EB Garamond or Literata | same serif, old-style figures in text |

Rules for pairing:

- Pair by contrast (serif + sans) or don't pair at all. Two similar sans faces look like a mistake.
- High-contrast display serifs (Cormorant, Playfair Display) are for 40 px and up. Below that their thin strokes
  break up; switch to the text face.
- One family with a real range of weights and optical sizes beats two families.

## System stacks

For single-file or offline output, or when no web font may be loaded:

```css
--sans:  ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
--serif: "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif;
--mono:  ui-monospace, "SF Mono", "Cascadia Code", Menlo, Consolas, monospace;
```

These differ per platform, so check widths on the screenshot instead of trusting line breaks.

## Scale

Pick a ratio and derive every size from the body size. Round to whole or half pixels.

| Ratio | Name | Use for | Steps from 17 px |
| --- | --- | --- | --- |
| 1.2 | minor third | dense interfaces, dashboards | 12 · 14 · 17 · 20 · 24 · 29 · 35 |
| 1.25 | major third | most pages and documents | 11 · 14 · 17 · 21 · 27 · 33 · 42 · 52 |
| 1.333 | perfect fourth | marketing pages, reports with big headings | 13 · 17 · 23 · 30 · 40 · 54 · 72 |
| 1.5 | perfect fifth | slides, posters, covers | 11 · 17 · 26 · 38 · 57 · 86 · 129 |

- Use fewer steps than the scale offers. A page usually needs: label, body, lead, h3, h2, h1. A poster needs three.
- Fluid headline sizes with `clamp()`, e.g. `font-size: clamp(2.75rem, 7vw, 5.5rem)`. Body text stays fixed.
- Fixed artboards (slides, posters) size type from the artboard: body about 2.5–3 % of the short side for slides
  (28–32 px on 1920×1080), headline 6–12 %. Nothing on a slide under 24 px.

## Setting text

| Setting | Body | Headline | Small capital label |
| --- | --- | --- | --- |
| Size | 16–19 px | from the scale | 11–13 px |
| Line height | 1.45–1.6 | 1.0–1.15 | 1.3 |
| Tracking | 0 | −0.01 to −0.03em, more as size grows | +0.08 to +0.14em |
| Measure | 45–75 characters (`max-width: 34rem` or `65ch`) | 12–20 characters per line reads strongest | one line |
| Weight | 400 | 400–600 for serifs, 600–700 for sans | 500–600 |

- Longer lines need more line height; narrow columns need less.
- Light text on dark looks heavier and tighter: add 0.01–0.02em tracking and avoid weights under 400 at body size.
- Space between paragraphs is about one line of body text. Space above a heading is at least twice the space below
  it, so the heading belongs to what follows.
- Never justify text on screen. Never stretch, squash or outline a typeface. Never fake small caps or italics from a
  font that lacks them (`font-synthesis: none`).

## Details that signal care

```css
h1, h2, h3 { text-wrap: balance; }
p { text-wrap: pretty; hyphens: manual; }
table, .num { font-variant-numeric: tabular-nums lining-nums; }
.label { text-transform: uppercase; letter-spacing: 0.1em; font-size: var(--t-1); }
body { font-optical-sizing: auto; -webkit-font-smoothing: antialiased; font-synthesis: none; }
```

| Write | Not | Where |
| --- | --- | --- |
| ’ “ ” | ' " | apostrophes and quotation marks |
| 2019–2026 (en dash) | 2019-2026 | ranges |
| 1920 × 1080 | 1920 x 1080 | dimensions |
| 10 km, 5 % with a non-breaking space (`&nbsp;`) | a unit wrapped onto the next line | numbers and units |
| … | ... | ellipsis |
| 1,250,000 or 1 250 000, one style throughout | mixed | large numbers |

Headline copy is part of the design: break lines by meaning (a `<br>` or a `max-width` in `ch`), keep articles and
prepositions with the word after them, and cut words until the headline fits in two or three lines.
