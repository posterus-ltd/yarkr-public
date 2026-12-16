# Engine contract

One HTML file, WebGL2, three.js (inlined). Everything below is what scenes and `scripts/shoot.mjs` rely on.

## Build prompt

Use this when asking an agent (or yourself) to build the engine:

> Build a single-file WebGL2 presentation engine with three.js. Scenes are objects with `id`, `title`, `enterWith`,
> `hud`, `beats[{dur, delay, hold, page}]`, `notes[]`, optional `href` and `create(ctx)`. Include beat-based advance and back,
> auto-play, transition shaders, warm-all preloading with a progress bar, adaptive resolution, and `#scene-beat` deep
> links. Keys: F, A, M, N, P (notes popup), O (thumbnail grid), `.` (black), Enter (open the scene's `href`). Put fonts and images inline as base64.
> Show a fallback message when WebGL2 is missing. Expose `window.deck` as specified.

## Scene object

| Field | Meaning |
| --- | --- |
| `id` | slug used in deep links (`#id-beat`) and screenshot names |
| `title` | shown in the overview grid and notes window |
| `enterWith` | transition name used when entering this scene |
| `hud` | `{ color, font }` for the overlay (page number, recurring device) drawn on the canvas |
| `beats[]` | `{ dur, delay, hold, page }` seconds: wait `delay`, animate over `dur`, auto-play then waits `hold`; `page` is the HUD label |
| `notes[]` | one string per beat; stage directions in (parentheses) |
| `href` | optional URL; Enter opens it in a new tab (`window.open(href, "_blank", "noopener")`) while this scene is current. Used by the closing `credits` scene |
| `create(ctx)` | called once at preload; returns the scene instance |

Scene instance:

| Method | Contract |
| --- | --- |
| `enter(fromBeat)` | scene becomes current or adjacent; allocate if freed |
| `step(beat, t)` | set state for beat index `beat` at progress `t ∈ [0,1]` (already eased by engine or scene). Must be a pure function of `(beat, t)`, so back and deep links are exact |
| `render(target, time, dt)` | draw into `target` (a `WebGLRenderTarget`), never the screen |
| `resize(w, h)` | update cameras and targets |
| `exit()` | dispose GPU resources the scene can rebuild |

## `ctx` passed to `create`

`{ renderer, THREE, width, height, fonts, assets, textTexture(str, font, px, color), clock, audio }`
`fonts` and `assets` come from `window.__FONTS` / `window.__ASSETS`. `textTexture` draws canvas text with an inlined
font and returns a `CanvasTexture`, so scenes never use DOM text.

## Frame pipeline

1. Current scene renders to target A. During a transition, the next renders to target B.
2. Transition shader: `uniform sampler2D from, to; uniform float progress; uniform vec2 res;` → composite.
3. Post: ACES tone mapping → bloom (threshold ~0.8) → halation (red-tinted wide bloom) → vignette → film grain
   (animated, ~0.04) → screen.
4. HUD drawn last.

Transitions: `fade`, `portal-in`, `portal-out`, `fold`, `wash`, `flaps`, `slam`, `line`, `tear`, `daybreak`. Each is
one fragment shader with the uniforms above; duration default 1.2 s, overridable per scene.

## Performance

- Preload: call `create`, `enter`, `step(last, 1)`, `render` once per scene behind a progress bar, then `exit` for
  non-adjacent scenes. `?quick` skips this.
- Adaptive scale: start at `min(devicePixelRatio, 1.5)`; if the median of the last 30 frames exceeds 20 ms, drop by
  0.1 (floor 0.5); raise again after 120 fast frames.
- Only the current, previous and next scenes stay allocated and only the current one animates.
- Thumbnails: after preload, read each scene's last beat into a small canvas (`320×180`) for the O grid.

## Navigation and keys

| Action | Key |
| --- | --- |
| Next beat (or next scene after the last beat) | → · space · click |
| Previous beat | ← |
| Full screen | F |
| Auto-play | A |
| Sound | M |
| Notes overlay | N |
| Notes in a second window (current + next note, timer) | P |
| Overview grid (click to jump) | O |
| Black screen | . |
| Open the current scene's `href` (no-op without one) | Enter |

URL: `#<id>-<beat>` (beat is 0-based) opens there; the hash updates as you move. `?quick` skips preload.

## `window.deck` (for testing)

```js
window.deck = {
  scenes: [{ id, title, beats: [...] }],   // plain data, no instances
  ready: Promise,                           // resolves after preload (or immediately with ?quick)
  goto(id, beat),                           // jump and play that beat from t = 0
  settled(),                                // Promise resolving when the current beat's delay + dur has elapsed
  stats: { fps, scale },                    // rolling average fps and current render scale
};
```

## Fallback

If `canvas.getContext('webgl2')` is null, replace the page with one line of plain text naming the browser requirement.
