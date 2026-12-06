---
name: cinematic-webgl-deck
description: Build a talk as a single offline HTML file that plays like a short film - a three.js/WebGL2 engine of scenes revealed beat by beat, with shader transitions, speaker notes, auto-play and inlined assets. Scene table first, engine once, one scene per turn, headless screenshots of every beat. Use when asked for a cinematic, animated, WebGL or three.js presentation, a keynote or conference talk where the slides are the show, or a "deck that doesn't look like slides".
---

# Cinematic WebGL deck

The deck is one HTML file (~5 MB) holding one full-window canvas. There are no slides as such: each **scene** draws
its own 3D or shader picture and reveals it over 3–4 **beats**, one per click. An engine handles navigation, timing,
transitions, preloading and the presenter tools. Fonts, images and three.js are inlined, so it opens offline from any
folder.

```
1 scene table ─▶ 2 engine ─▶ 3 one scene per turn ─▶ 4 screenshot every beat ─▶ 5 bundle ─▶ 6 rehearse
```

**Check fit first.** This is far more work than an ordinary work deck needs. Use it when the talk itself is the show
(keynote, launch, conference). For a status update or pitch, say so and suggest a normal deck instead.

## 1. Write the talk before any code

Make a table with one row per scene (template and a worked example in
[references/scene-table.md](references/scene-table.md)):

| id | One idea | Visual metaphor | Beats (3–4) | Note per beat | Enter with |
| --- | --- | --- | --- | --- | --- |

Sharpen it with the user before building:

- **One idea per scene.** If a row needs "and", split it.
- **One physical metaphor per scene** (an anchor chain, dominoes, a lantern, a calendar), never a chart.
- **Numbers live in the notes, not on screen.** Every claim in the notes has a date and a source; ask for them.
- **One recurring device** across the deck (e.g. page numbers that climb the Fibonacci sequence to ∞).
- **A deliberate opening and a callback ending.** Example: open on a dull Arial agenda slide, then break it; close on
  the same dull "Any questions?" template, tilted by one degree as a callback to an earlier scene.

Don't start step 2 until the user signs off on the table.

## 2. Build the engine once

Build the engine with no real scenes, only two placeholder scenes, so navigation and transitions can be tested on
their own. The full contract (scene object, `ctx`, transitions, keys, deep links, `window.deck` for testing) is in
[references/engine-spec.md](references/engine-spec.md). Follow it exactly; the verification script depends on it.

The scene object:

```js
{ id: "boat", title: "Anchor", enterWith: "fold",
  hud: { color: "#fff", font: "monoMed" },
  beats: [{ dur: 4, delay: 2.2, hold: 2.5, page: "233" }, /* … */ ], // one click plays one beat
  notes: ["One line per beat, with stage directions in (parentheses)"],
  create(ctx) { return { step, render, enter, exit, resize }; } }
```

The engine must:

- step forward and back through beats; auto-play waits `delay + dur + hold` per beat
- blend scenes with named transition shaders: `fade`, `portal-in`, `portal-out`, `fold`, `wash`, `flaps`, `slam`,
  `line`, `tear`, `daybreak`
- render every scene once behind a loading bar before the talk starts (shader compile, texture upload), skipped by
  `?quick`
- lower the render scale when frames are slow, and pause scenes that aren't adjacent to the current one
- capture a thumbnail per scene for the overview grid
- finish every frame with tone mapping, bloom, film grain, vignette and halation
- show a plain message when WebGL2 is missing

Presenter keys: → / space / click next · ← back · F full screen · A auto-play · M sound · N notes · P notes in a
second window · O all-scenes grid · `.` black screen. `#boat-2` opens scene `boat` at beat 2.

## 3. Build one scene per turn

Take one row of the table and build only that scene. Brief for each:

- Make it look like a film still, not a chart: lighting, depth, grain, a single focal point.
- Animate each beat over its `dur`, eased; `step(beat, t)` must be pure in `(beat, t)` so going back and deep links
  land on the same frame.
- Text on screen is set in the canvas with the inlined fonts, never as DOM text. Keep it to a few words.
- Change one thing per iteration, then verify (step 4) before the next change.

Dispose geometries, materials and render targets in `exit`, or long talks leak GPU memory.

## 4. Verify every beat yourself

"It compiles" is not done. After each scene and before handing over:

```bash
node scripts/shoot.mjs deck.html out/      # needs: npm i -D playwright && npx playwright install chromium
```

It opens `deck.html?quick#<id>-<beat>` for every beat, waits for the beat to finish, saves
`out/<id>-<beat>.png`, and prints console errors and the measured frame rate per beat. Then:

- **Look at every screenshot** (Read the PNGs). Check composition, legibility of the few words on screen, that the
  beat actually reveals something new, and that nothing is cropped at 16:9 and 4:3.
- Fix every console error and WebGL warning.
- Investigate any beat below ~50 fps on the test machine; headless GPUs are slower than a laptop, so compare beats
  relative to each other.

## 5. Bundle into one file

```bash
node scripts/inline.mjs src/index.html assets/ dist/deck.html
```

It inlines local `<script src>` and `<link rel=stylesheet>` files, and turns `assets/fonts/*` into `window.__FONTS`
and `assets/img/*` into `window.__ASSETS` (base64 data URLs keyed by file name without extension). Then confirm the
file has no network dependency: open `dist/deck.html` from a different folder with the network off, or run
`shoot.mjs` against it (it blocks all non-`file:` requests and reports them).

## 6. Rehearse

Run it with **A** to time the whole talk against the slot, and read the notes in the **P** window on the second
screen. Adjust `hold` values, not `dur`, to fit the time; the animation pacing is part of the picture.

## Pitfalls

- A scene that renders DOM text or loads a URL breaks the single-file, full-canvas rule; route everything through
  `ctx`.
- Shader compile on first view causes a stutter mid-talk; that's what the warm-all preload is for. Don't skip it in
  the real run (`?quick` is for testing only).
- Transitions read both scenes' render targets; a scene that renders straight to the screen breaks them.
- `devicePixelRatio` 2–3 on a projector laptop can halve the frame rate; the adaptive scale must start at ≤ 1.5 × CSS
  pixels.
- Autoplay audio is blocked until the first user gesture; start sound muted and let M or the first click enable it.
