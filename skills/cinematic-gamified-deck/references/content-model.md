# Content model

Every word the audience reads lives in a folder of small JSON files, one per section of the talk. Editing the talk
is editing JSON; translating it is adding files; the code holds no sentence. `scripts/content.mjs` checks the folder
and compiles it into one bundle, which is embedded in the finished HTML file as a block of plain JSON.

## The folder

```
content/
  deck.json                  # the manifest: which sections, in which order, in which languages
  ui.json                    # every word of the HUD: prompts, buttons, toasts, intro, names of beasts, credits
  sections/
    cover.json               # one section = one slide = one station = one row of the quest table
    count.json
    …
  i18n/
    de/
      ui.json                # the same shape as the source file, holding only the texts
      sections/count.json
```

### `deck.json`

```json
{
  "id": "state-of-agent-skills",
  "sourceLocale": "en",
  "locales": ["en", "de"],
  "sections": ["cover", "who", "kinds", "count", "dupes", "thanks", "sources"]
}
```

The order of `sections` is the order of the talk and of the stations on the road. Reordering the talk is moving one
line; nothing else refers to a section by position.

### A section

```json
{
  "id": "count",
  "type": "stat",
  "gate": "beast",
  "eyebrow": "The count",
  "title": "Most skills have one user: their author",
  "loot": "Written once, used once",
  "note": "(Fight while saying the number.) Source: registry snapshot, 2026-03-01.",
  "body": {
    "value": "71%",
    "label": "of public skills were installed by one person",
    "points": ["Median installs: 1", "Top 1% of skills: 64% of installs"]
  },
  "data": { "image": "registry-chart", "holdSeconds": 8 }
}
```

| Field | Required | Meaning |
| --- | --- | --- |
| `id` | yes | The file's name. Names the deep link (`#count`), the screenshots and the scene file. |
| `type` | yes | Picks the slide component (`title`, `stat`, `quote`, `list`, `closing`, …). One component per type. |
| `title` | yes | Shown on the slide and on the station in the world. |
| `gate` | no | `open` (default), `beast`, `boss` or `cache`: the Guard column of the quest table. |
| `eyebrow`, `loot`, `note` | no | The line above the title, the one line to remember, the speaker's note. |
| `body` | no | Whatever the slide component of this `type` needs. Its shape is set by the type. |
| `data` | no | Everything that is **not** words: asset names, URLs, numbers for a chart, hold times. |

Two rules make the files safe to edit and to translate:

- **Every string outside `data` is text for a reader.** Put asset names, URLs, ids and numbers under `data` (at any
  depth), where a translation cannot reach them.
- **`id`, `type`, `gate` and `data` are structure.** Only the source file sets them.

### `ui.json`

Nested by area, addressed with a dot path (`prompt.sealed`). Values are templates with named placeholders:

```json
{
  "progress": "{done} of {total}",
  "prompt": { "walk": "Walk through to {title}", "sealed": "Sealed. Send {guardian} off first" },
  "action": { "jump": "Jump", "fire": "Fire", "next": "Next", "map": "Map" },
  "guardian": { "drake": "a drake", "hoarder": "The Hoarder" },
  "toast": { "stations": { "one": "{count} station left", "other": "{count} stations left" } }
}
```

A text that changes with a number is an object keyed by plural category (`zero`, `one`, `two`, `few`, `many`,
`other`); the HUD picks the key with `Intl.PluralRules`. Numbers and dates are formatted with `Intl` for the current
locale, never by hand.

## Translations

A translation file has the same name and shape as its source file and restates **only the texts**:

```json
{ "title": "Die meisten Skills haben genau einen Nutzer: ihre Autorin", "loot": "Einmal geschrieben, einmal benutzt",
  "body": { "label": "aller öffentlichen Skills hat eine einzige Person installiert", "points": [null, "Top 1 %: 64 % der Installationen"] } }
```

- Anything left out falls back to the source text, so a half-translated talk still plays.
- Lists are matched by position; `null` skips an item. Add or remove an item in the source and in every translation.
- A text that is the same in the other language (`"71%"`) is restated as it is; that is how the file says it was
  looked at.
- Placeholders must be kept as they are. The script rejects a translation that drops or renames one.

## The script

```bash
node scripts/content.mjs content/ build/content.json --scenes scenes/ --pseudo
```

It fails, writing nothing, when:

- a listed section has no file, a file is not valid JSON, or `id` differs from the file name
- `type` or `title` is missing, or `gate` is not one of the four values
- the first station on the road is guarded, or a station before the last is a `boss`
- a translation touches structure, restates something that is not a text in the source, or changes placeholders
- with `--scenes`: a scene names a station that is not a section, names a `text` that is not in `ui.json`, holds a
  function, or cannot be loaded on its own

It warns about untranslated texts (errors with `--strict`, for the release build), section files that are not listed,
and more than a third of the stations being guarded.

`--pseudo` adds the locale `zz`, in which every text is wrapped in `⟦ ⟧`. Open the quest with `?lang=zz`: any word on
screen without brackets is hard-coded in the source. `scripts/playthrough.mjs` runs this check by itself when the
bundle has the locale. Leave `--pseudo` out of the release build.

### The bundle

```json
{
  "schema": 1,
  "deck": { "id": "…", "sourceLocale": "en", "locales": ["en", "de"], "sections": ["cover", "…"] },
  "locales": {
    "en": { "ui": { … }, "sections": { "cover": { … }, "count": { … } } },
    "de": { "ui": { … }, "sections": { … } }
  }
}
```

Every locale is complete: fallbacks are already filled in, so the app never merges anything.

## Reading it in the app

The app reads the bundle from one place, the same in development and in the finished file:

```html
<script type="application/json" id="deck-content"></script>
```

```js
const bundle = JSON.parse(document.getElementById('deck-content').textContent);
```

No `fetch`: the finished file is opened from disk, where `fetch` of a neighbouring file is blocked. In development a
small Vite plugin fills the element and reloads on every edit:

```js
// vite.config.js
import { compileContent } from './scripts/content.mjs';

const deckContent = () => ({
  name: 'deck-content',
  configureServer: (server) => {
    server.watcher.add(['content/**', 'scenes/**']);
    server.watcher.on('change', (file) => /\/(content|scenes)\//.test(file) && server.ws.send({ type: 'full-reload' }));
  },
  async transformIndexHtml(html) {
    const { bundle, errors } = await compileContent({ contentDir: 'content', scenesDir: 'scenes', withPseudo: true });
    if (!bundle) throw new Error(errors.join('\n'));
    const json = JSON.stringify(bundle).replace(/</g, '\\u003c');
    return html.replace('id="deck-content">', () => `id="deck-content">${json}`);
  },
});
```

For the finished file, `scripts/inline.mjs --content build/content.json` fills the same element (pretty-printed, so
it can be read and edited in place).

## Locale at run time

- **Choice**, first match wins: `?lang=`, the locale stored from the last visit, the first of `navigator.languages`
  the deck has (by full tag, then by language), `sourceLocale`.
- **One translator**: `t(key, values)` for `ui.json`, and the current locale's `sections[id]` for a slide. Nothing
  else reads the bundle. A missing key returns the key itself and logs one console error, which the playthrough
  reports.
- **Switching** (a language button in the HUD, `window.quest.setLocale`) sets `<html lang>` and `dir`, re-renders the
  HUD and the open slide, and redraws the stations' canvas labels. The world is not rebuilt and the hero stays where
  they are: the quest's state holds section ids, never text.
- **Right-to-left** locales: lay the HUD out with logical properties (`inset-inline-start`, `margin-inline`), so
  `dir="rtl"` mirrors it without a second stylesheet. The world itself is not mirrored.
- **Fonts**: check that the typefaces cover every locale's script before promising a language; canvas labels show
  boxes for missing glyphs and no fallback font steps in.

## What stays out of the content

- How a station looks and what happens there: that is the scene ([scene-language.md](scene-language.md)).
- Tuning numbers of the game (health, speeds, radii): the world scene.
- Markup. A text is a sentence, not HTML. Where a slide needs emphasis, allow `*one*` inline mark and render it in
  the component, so no translation can break the page.
