# Colour palettes

Eight palettes that pass `scripts/palette-check.mjs` with no failures and no warnings, and how to build your own.
The same values are in [palettes.json](palettes.json) for scripts.

## Ready palettes

| Name | bg | surface | ink | muted | line | accent | on-accent |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `paper-ink` | `#F6F2EA` | `#FFFDF8` | `#1C1A17` | `#6B655C` | `#DDD5C7` | `#B4411F` | `#FFFDF8` |
| `gallery` | `#F4F5F3` | `#FFFFFF` | `#15181A` | `#5E666B` | `#D9DDDA` | `#1F4FD8` | `#FFFFFF` |
| `swiss-signal` | `#FAFAF8` | `#FFFFFF` | `#111111` | `#666666` | `#DEDEDA` | `#E4002B` | `#FFFFFF` |
| `forest-bone` | `#F1EEE4` | `#FBF9F2` | `#1B2A22` | `#5C675F` | `#D6D2C2` | `#1F6B4A` | `#FBF9F2` |
| `oxblood` | `#F7F1EE` | `#FFFBF9` | `#23161A` | `#6F5E62` | `#E2D5D1` | `#7A1F2B` | `#FFFBF9` |
| `aegean` | `#EEF3F4` | `#FAFCFC` | `#0F2530` | `#51666F` | `#CFDCDF` | `#0B6E7C` | `#FAFCFC` |
| `midnight` | `#0E1116` | `#171B22` | `#ECEEF1` | `#9AA3AF` | `#2A303A` | `#E8B34B` | `#14110A` |
| `graphite` | `#141312` | `#1E1C1A` | `#EFEBE4` | `#A39C91` | `#312E2A` | `#D9623B` | `#160C07` |

| Name | Character | Fits direction | Works for |
| --- | --- | --- | --- |
| `paper-ink` | warm paper, black ink, vermilion | Editorial, Archival | essays, reports, books, cultural work |
| `gallery` | cool white wall, ultramarine | Swiss, Editorial | portfolios, product pages, documentation |
| `swiss-signal` | near-white, black, signal red | Swiss | posters, data, anything typographic |
| `forest-bone` | bone, deep green | Warm modern | wellness, food, sustainability, hospitality |
| `oxblood` | blush paper, wine red | Quiet luxury, Archival | fashion, wine, law, invitations |
| `aegean` | pale sea grey, teal | Editorial, Warm modern | health, finance, travel |
| `midnight` | blue-black, amber | Dark technical | developer tools, dashboards, keynotes |
| `graphite` | warm black, ember orange | Dark technical, Quiet luxury | film, audio, architecture, night-mode decks |

Every accent here also passes 4.5:1 on its background, so it may be used for links and small text.

## What each role does

| Role | Job | Share of area |
| --- | --- | --- |
| `bg` | the page | about 60 % together with empty surface |
| `surface` | a raised or inset area: card, code block, table header. Barely different from `bg` | |
| `ink` | text, icons, strong lines | about 30 % |
| `muted` | secondary text, captions, axis labels. Still ≥ 4.5:1 | |
| `line` | 1 px rules and borders | |
| `accent` | the one thing: primary button, key figure, link, one shape | 10 % or less |
| `on-accent` | text on a filled accent | |

Useful derived values, made in CSS so they follow the tokens:

```css
--accent-soft: color-mix(in oklch, var(--accent) 12%, var(--bg));   /* tinted background behind a highlight */
--ink-soft:    color-mix(in oklch, var(--ink) 6%, var(--bg));       /* hover on rows, zebra stripes */
--shadow:      0 8px 30px color-mix(in oklch, var(--ink) 12%, transparent);
```

## Building your own

1. **Start from the accent.** Take the brand colour, or choose a hue that fits the mood: reds and oranges are warm
   and urgent, blues calm and exact, greens natural, deep wine or navy formal. Prefer deep, slightly muted colours
   over fully saturated ones; they age better and sit next to text.
2. **Tint the neutrals towards it.** In `oklch()`, keep the accent's hue (or a neighbour within about 30°) and set a
   very low chroma:

   ```css
   --bg:      oklch(0.96 0.01 80);   /* light: L 0.95–0.98, C 0.005–0.015 */
   --surface: oklch(0.99 0.005 80);
   --line:    oklch(0.87 0.015 80);
   --muted:   oklch(0.50 0.015 80);
   --ink:     oklch(0.22 0.01 80);   /* L 0.15–0.25 */
   ```

   For a dark palette flip the lightness: `bg` 0.15–0.19, `surface` 0.03–0.05 above it, `line` about 0.30, `muted`
   about 0.70, `ink` 0.92–0.95. Lower the accent's chroma a little and raise its lightness so it does not vibrate.
3. **Check it.** Convert to hex and run `node scripts/palette-check.mjs palette.json`. Fix failures by moving
   lightness, not hue.
4. **Test it at 60 / 30 / 10** on the real layout and look at the screenshot. A palette is judged in proportion, not
   as swatches.

## Rules

- A dark version is a second palette with its own values, not the light one inverted.
- Don't signal with colour alone. Pair it with a label, an icon or a position.
- Status colours (success, warning, danger), when a UI needs them, are muted to the palette's chroma and used only
  for status. They are not extra accents.
- Gradients: only between two neighbours of the same hue, low contrast, large and slow, as a surface. Never rainbow,
  never on text.
- Brand colour that fails contrast as text: keep it for shapes and large type, and add a darker step of the same hue
  for text and buttons. Say so to the user.
- Print: colours shift in CMYK, bright blues and oranges most. Ask for the brand's CMYK or Pantone values instead of
  converting by guess.
