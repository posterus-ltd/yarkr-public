# Composition

How to place things so the eye knows where to go.

## The grid

```
│ margin │ 1 │ 2 │ 3 │ 4 │ 5 │ 6 │ 7 │ 8 │ 9 │10 │11 │12 │ margin │
          └── headline: 1–8 ──────────────┘
          └── text: 1–6 ──────┘       └ aside: 9–12 ┘
```

```css
.grid { display: grid; grid-template-columns: repeat(12, 1fr); column-gap: var(--s3);
        max-width: 76rem; margin-inline: auto; padding-inline: clamp(1.25rem, 5vw, 4rem); }
```

- 12 columns from about 1000 px up, 6 for tablets, 4 for phones. One gutter value everywhere.
- Useful splits: 8 + 4, 7 + 5 (close to the golden section), 6 + 6, 4 + 4 + 4, 3 + 9. Avoid near-misses such as 6.5.
- Leave columns empty on purpose. Text in columns 1–6 with 7–12 blank is a layout, not a mistake.
- Vertical rhythm: section gaps from the top of the space scale (`--s6`, `--s7`), gaps inside a section from the
  middle, gaps inside a component from the bottom. Three tiers, clearly different.

## Hierarchy

Give each view exactly three levels and decide what belongs to each before styling.

| Level | Role | Tools (use one or two, not all) |
| --- | --- | --- |
| 1 | the one thing | largest size, or the only colour, or the most space around it |
| 2 | what explains or supports it | medium size, ink colour, normal weight |
| 3 | everything else: labels, meta, legal | small, muted colour |

Contrast has to be obvious. If two things differ, make them differ a lot (17 px next to 21 px looks like an error;
17 next to 40 looks like a decision). If they don't need to differ, make them identical.

## Reading order

- People scan left to right and top to bottom in LTR scripts: put the entry point top left or on the strongest
  contrast, and the action where the scan ends (bottom right, or directly under the argument).
- One primary action per view. A second action is plain text or an outline, never a second filled button.
- Lines, arrows, gazes in photos and the direction of motion all point. Make them point at the content, not off the
  page.

## Balance and proportion

```
 symmetric (formal, still)       asymmetric (alive, modern)        golden section (38 / 62)
┌──────────────────────┐        ┌──────────────────────┐          ┌────────┬─────────────┐
│                      │        │ ████████             │          │        │             │
│       ██████         │        │ ████████             │          │  text  │    image    │
│        ────          │        │ ────                 │          │        │             │
│         ··           │        │                   ·· │          │        │             │
└──────────────────────┘        └──────────────────────┘          └────────┴─────────────┘
```

- Visual weight comes from size, darkness, saturation, density and isolation. A small dark element far from the
  centre balances a large light one near it.
- Proportions that keep working: 1:1, 2:3, 3:4, 4:5, 16:9 and the golden section 1:1.618. Use one or two ratios for
  all image and block shapes in a piece.
- Place the focal point on a third line or its crossing. In a single-image layout, the horizon or main edge sits on a
  third, not in the middle.
- Odd counts (3, 5) of repeated items read as a group; two reads as a comparison; four as a table.
- Tension is good in small amounts: one element that breaks the grid (bleeds off the edge, overlaps a boundary) works
  only when everything else keeps it.

## Whitespace

- Macro space (margins, between sections) sets the tone: more space reads as calmer and more expensive. Micro space
  (line height, padding, tracking) sets legibility.
- Padding inside a container is at least the gap between its children. Text never touches an edge.
- When two groups feel connected that shouldn't, double the gap before reaching for a line.
- Empty does not mean unfinished. Resist filling a quiet area with a decorative shape, pattern or icon.

## Images and graphics

- Choose images for one clear subject, a calm background and light from one direction. Crop tighter than feels safe.
- Give all images the same grade: one of full colour, duotone in the palette, or monochrome. Mixed grades look
  collected, not designed.
- Text on an image needs a calm area of the photo or a flat overlay in `--bg` or `--ink` at 60–80 %. Not a text
  shadow.
- Full-bleed or clearly inset with margin. An image that almost reaches the edge looks like a bug.
- Diagrams follow the same tokens: `--ink` strokes at one width, `--muted` labels, the accent for the path or node
  that is the point, and everything on a grid with equal gaps.

## Formats

| Use | Size (px unless noted) | Safe margin | Notes |
| --- | --- | --- | --- |
| Slide 16:9 | 1920 × 1080 | 96–120 | body ≥ 28, one idea per slide, at most about 30 words |
| Link preview (Open Graph) | 1200 × 630 | 60–80 | read at thumbnail size: title ≥ 56, 8 words or fewer |
| Square social post | 1080 × 1080 | 80–100 | centre-weighted crops appear in grids |
| Portrait social post (4:5) | 1080 × 1350 | 80–100 | most feed area of the common sizes |
| Story / vertical video (9:16) | 1080 × 1920 | 80 sides, about 250 top and bottom | app chrome covers the top and bottom bands |
| A4 portrait, print | 210 × 297 mm | 15–20 mm, plus 3 mm bleed if printed to the edge | body 9.5–11 pt, 300 dpi images |
| US Letter portrait, print | 8.5 × 11 in | 0.6–0.8 in | as A4 |
| Poster (A2, A1, 18 × 24 in) | by sheet | 8–10 % of the short side | three sizes of type: read from 5 m, 1.5 m, 0.5 m |
| Web page | fluid, 360 to 1440+ wide | clamp(20px, 5vw, 64px) | content max-width 72–80 rem, text max 65ch |

For print from HTML set `@page { size: A4; margin: 0 }` and lay out in mm. For fixed artboards make the root element
exactly the artboard size and screenshot it at that viewport with `scripts/shoot.mjs --sizes WxH`.

## Layout recipes

**Title slide or cover**

```
┌────────────────────────────────────────┐
│ LABEL · DATE                           │
│                                        │
│ Large headline in                      │
│ two or three lines                     │
│                                        │
│ ──────                                 │
│ Name, role                    logo/mark│
└────────────────────────────────────────┘
```

**Statement slide**: one sentence at 6–8 % of the height, in columns 1–9, vertically a little above centre. Nothing
else except a small label and page number.

**Number slide or stat block**: the figure at the top of the scale in the display face, a one-line label under it in
muted, the source at the smallest size. One figure per view; three at most side by side, same baseline.

**Landing page hero**: label, headline (≤ 10 words), one paragraph (≤ 30 words), one filled button, one plain link.
Image or product view on the right 5–6 columns, or below at full width. No badge row, no logo cloud above the fold.

**Poster**: one dominant element taking 50–70 % of the area (a word, a figure or an image), a second block of facts
aligned to it, a small footer. Read order by size alone.

**Report or one-pager**: a 12-column grid with text in 7–8 columns and a narrow margin column for labels, figures
and notes. Headings hang in the margin column or sit flush with the text, one or the other throughout.
