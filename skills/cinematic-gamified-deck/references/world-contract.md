# World contract

Everything the HUD, the tests and `scripts/playthrough.mjs` rely on. Names are suggestions except where marked
**fixed**; the shapes are the point.

## The words

One vocabulary, used in the quest table, the JSON, the scenes, the code and the HUD. Don't introduce synonyms
(`level`, `stage`, `enemy`, `page`); a second word for the same thing is how the model and the code drift apart.

| Word | Means |
| --- | --- |
| **Deck**, **section** | The talk and one slide's worth of it: the content |
| **Quest**, **station** | The talk as something to walk, and the place on the road where one section waits |
| **Gate** | What decides whether a station can be entered: `open`, `beast`, `boss`, `cache` |
| **Guardian** | The beast at a guarded station |
| **Sealed, open, done** | The three states of a station |
| **Loot** | A section's one line to remember |
| **Progress device** | What the world gains for every station done |
| **Scene**, **trigger**, **step**, **verb** | The staging of the world or of one station; when a step list runs; one line of it; what a step does |

## Modules

Four contexts and the two folders of data they run on. Dependencies point one way: down this list, never up, and
never sideways between `world` and `hud`.

```
content/                  # the words, as JSON              → content-model.md
scenes/                   # the staging, as plain data      → scene-language.md
src/
  talk/                   # DOMAIN  the deck: sections, locales, the translator t(). Pure.
    deck                  #   Deck and Section, built from the bundle; refuses a bundle of another schema
    translator            #   t(key, values), plural and number formatting, locale choice
  quest/                  # DOMAIN  the rules of walking the talk. Pure: no three.js, no DOM, no text.
    quest                 #   the Quest aggregate: stations, their states, commands, events
    gate                  #   one policy per gate kind (open, beast, boss, cache)
    layout                #   road, station sites, gate crossing
    combat                #   health numbers, target picking, attack timing
  staging/                # APPLICATION  scenes: resolve, verb registry, runner. Pure; verbs are plugged in.
  world/                  # ADAPTER  three.js. Draws the quest, senses what the hero does, implements world verbs.
    palette               #   design tokens as hex, glow(), seededRandom()
    stage                 #   renderer, scene, fog, lights, composer (bloom), quality tier
    field                 #   ground and road, and the progress device
    hero                  #   the character: run, turn, jump, fire pose, obstacles, click-to-walk
    camera-rig            #   follow, drag, zoom, fight framing, shake, map view
    station               #   one gate: frame, surface, title texture, state looks, hit area
    beast, battle         #   guardians and the fight loop
    bolts, sparks         #   projectiles and particles (one pooled Points/InstancedMesh each)
    labels                #   canvas-texture text
    keyboard, pointer     #   input
    verbs/                #   camera.*, burst, progress.spread, time.scale, …: one file each
    quest-world           #   the factory that wires all of the above and owns the frame loop
  hud/                    # ADAPTER  DOM over the canvas
    slides/               #   one component per section type, in a registry keyed by `type`
    verbs/                #   hud.*, slide.open
    …                     #   intro, progress, prompt, action bar, minimap, station list, slide overlay, toast
  app/                    # COMPOSITION ROOT  the only module that knows all the others
    main                  #   read the bundle → deck → quest → world + HUD → register verbs → run scenes
    test-hook             #   window.quest
```

- `talk`, `quest` and `staging` run in Node with no browser; that is where the unit tests are.
- `world` and `hud` never import each other. Both see the quest's read model and its events; both are told what to do
  by verbs.
- `app` is wiring only: no rule, no drawing, no text.

## Design rules

The same five principles, stated as what they mean here.

- **One reason to change.** A file changes for one kind of request: a wording change touches `content/`, a staging
  change `scenes/`, a rule change `quest/`, a look change `world/`. If one request needs edits in three contexts, a
  boundary is in the wrong place.
- **Extend by adding a file.** A new section type is a JSON `type` and one slide component in the registry. A new gate
  mechanic is one gate policy. A new effect is one verb. None of these edits the code that uses them: no `switch`
  over types or kinds outside a registry.
- **Every gate keeps the gate's promises.** Whatever the mechanic, a gate can be asked its state, can be cleared
  without playing (the escape hatch), and ends `open`. The quest and the playthrough treat all gates alike.
- **Narrow ports.** A slide component gets its section and `t`. A verb gets its step and the few things it acts on.
  Nothing is handed the whole world "in case".
- **The rules own their dependencies.** `quest` and `staging` define what they need (a clock, a seeded random source,
  a content source) and are given it; they import no adapter. Tests pass a fake clock and run a whole fight in a
  millisecond.

And for the code itself: names from the table above; functions that do one thing at one level; no number about this
talk in `src/` (it is in a scene) and no sentence in `src/` (it is in the content); a comment says why, never what.

## The quest (domain)

The Quest is the single owner of what is true: which stations are sealed, open or done, which slide is open, whether
the talk is complete. The world and the HUD report and obey; neither keeps its own copy.

```ts
createQuest(deck, layout) → {
  stations: [{ index, id, gate, site, hidden }],        // ids, never text; text is t() and deck.section(id)
  state() → { open: index|null, done: [..], sealed: [..], complete: bool },
  // commands
  clearGuardian(index), enter(index), leave(), hopTo(index),
  // events
  on(event, listener) → unsubscribe,
}
```

| Event | Payload | Raised by |
| --- | --- | --- |
| `StationApproached` | `index`, `isSealed` | the world sensing the hero in reach |
| `GuardianHit`, `GuardianLastHit` | `index`, `health` | the world's battle |
| `GuardianCleared` | `index` | `clearGuardian` (a won fight or an escape hatch) |
| `StationEntered` | `index` | `enter`, `hopTo` |
| `StationDone` | `index` | `leave` or `hopTo`, the first time |
| `QuestCompleted` | | the last station on the road done |

The scene runner maps events to triggers one to one (`StationApproached` → `approach` or `sealed`, `GuardianCleared`
→ `cleared`, …). Commands that make no sense in the current state (`enter` on a sealed station) do nothing and
return false; they never throw during a talk.

## Coordinates and layout (quest)

Ground plane is x/z, y is up. A **heading** is radians, 0 facing +z, π/2 facing +x.

```ts
Point      { x, z }
Placement  extends Point { heading }
Site       extends Placement { arrival: Placement, exit: Placement }   // heading = direction of travel

layoutStations(count) → Site[]          // evenly spaced by arc length along the road polyline
roadLegs(count) → Point[][]             // leg 0 up to station 0, leg k from k-1 to k, a tail past the last
spawnFor(first) → Placement             // a short walk before station 0, facing it
crossesGate(before, after, site) → boolean   // did this step pass through the opening, from either side?
```

- `arrival` is on the road in front of the station, facing it, far enough to read the title and take in the beast
  (about 3 gate widths). `exit` is on the road beyond it, facing onward, further than the camera's trailing distance.
- Measure `arrival` and `exit` back and forth **along the road**, not along the station's heading, so they stay on
  the road just after a corner.
- Minimum gap between neighbouring stations: larger than the fight radius, so fights never overlap.
- Hidden caches are placed by hand off the road and are not part of `roadLegs`.

The road's points, the caches' positions and every distance above come from the world scene; `layout` is the pure
function from those to sites. Invariants to unit-test are listed in SKILL.md step 8.

## Station states (quest)

```ts
GuardKind  none | beast | boss
State      sealed | open | done
stateOf(isDone, isGuarded) = isDone ? done : isGuarded ? sealed : open
```

A sealed station's surface is solid (an obstacle); an open or done one is walked through.

## The factory

```ts
createQuestWorld({
  canvas,
  scene,                           // the resolved world scene: ground, palette, cast, station builds
  stations: [{ index, id, site, gate, hidden }],
  labelOf(index) → { number, eyebrow, title },   // text for the station's surface, in the current locale
  clock, random,                   // given, so tests and attract mode can drive them
  // what the world senses; the app turns these into quest commands
  onReach(index | null),           // the station within reach changed
  onCrossed(index),                // the hero walked through an open gate
  onGuardian(status | null),       // { index, kind, health, maxHealth } of the beast being fought
  onGuardianFell(index),
  onHealth(health), onDowned(),    // the hero
  onNext(),                        // fast-travel key pressed; the quest knows which station is next
  onMapChange(isAloft),
}) → {
  verbs,                           // { 'camera.sweep': { schema, run }, … } for the scene runner's registry
  show(questState), setPaused(bool),
  relabel(),                       // the locale changed: redraw the stations' canvas labels
  travelTo(index), leaveStation(index),
  jump(), fire(), showMap(bool),
  stationRect(index) → { left, top, width, height } | null,   // the opening on screen, for the iris
  snapshot() → { x, z, heading, foes: Point[] },              // for the minimap, read per frame
  dispose(),
}
```

The world decides nothing about the quest: it reports that the hero crossed a gate, the app calls `quest.enter`, the
quest raises `StationEntered`, and the scene's `enter` list opens the slide. `show(questState)` is the only way a
station's look changes.

Throw from the factory when WebGL is unavailable; the app catches it and shows the plain slide view, which is the
same slide components over the same content with no world.

With a UI framework: create the world in an effect keyed on the canvas, keep the latest callbacks in a ref and call
through it, return `dispose` as the cleanup. The quest's state is the quest's; the framework only renders it.

## Frame order

```
delta = min(clock delta, 0.05)             // a tab coming back must not teleport the hero
if not paused:
  hero.update → battle.update → rig.frameFight → check gate crossings → update focus → handle one-shot keys
if hero started moving this frame: leave the map view
rig.update → field/particles/stations update → stage.render
```

After any teleport (fast travel, stepping out), copy the hero's position into the "previous position" used by the
crossing test and snap the camera, or the jump counts as walking through every gate in between.

## Hero

- Run forward, slower backward, turn, strafe; click-to-walk steers around obstacles (station pillars, sealed
  surfaces) and stops within arm's reach of the target.
- **Jump**: vertical only, a fixed arc of about half a second, no double jump, steering allowed in the air. While
  airborne the hero is immune to ground attacks. All crossing and obstacle tests use x/z only.
- **Fire**: a short cooldown (about 0.3 s), auto-target the nearest beast within range and turn to face it; with no
  beast in range the bolt flies straight ahead, so the key always does something.
- Health is small (about 5) and comes back by itself after a few quiet seconds. At zero: knocked down, `onDowned`,
  full health, and every beast holds fire for a few seconds.

## Camera rig

State: yaw, pitch, distance (user-controlled, clamped), plus three eased blends in 0..1: `fight`, `shake`, `map`.

- Follow: focus point eases to the hero's head; yaw eases back behind the hero while they run and no drag is active.
- Fight: pull back, drop and look up in proportion to `fight`, which the battle sets from the beast's nearness.
- Map: `position = lerp(followPosition, aloft, smooth(map))`, `lookAt = lerp(followTarget, mapCentre, smooth(map))`.
  `aloft` is recomputed on resize so the road's half-width fits: `height ≥ halfWidth / (tan(fov/2) · aspect)`.
  `showMap(isOn, rate)` only sets the goal and the speed; the ending uses a slower rate.
- Lens: widen the vertical field of view when aspect < 1 so the horizontal view stays roughly constant, up to a cap.
- Keep the camera above the ground.

## Stage

- `WebGLRenderer` → `EffectComposer` on a half-float multisampled target → `RenderPass` → bloom (threshold ≈ 0.9) →
  `OutputPass`.
- Quality tier by `matchMedia("(pointer: coarse)")`: pixel ratio capped at 2 / 1.5, MSAA 4 / 2.
- Exponential fog in the background colour; density interpolated down as the camera's altitude rises.
- No shadow maps; a hemisphere light and one directional key light are enough and cost nothing.
- `glow(hex, k)` multiplies a colour past 1.0 so bloom picks it up; use it only for bolts, station surfaces, beacons
  and the progress device.

## Text in the world

Draw number, eyebrow and title to a 2D canvas at 2× and use it as a `CanvasTexture` on the station's surface. Wrap by
measuring; cap the lines and end with an ellipsis. Await `document.fonts.ready` and `document.fonts.load(font)` for
each face before drawing, and redraw nothing per frame. The text comes from `labelOf(index)`; `relabel()` redraws
every station once after a locale switch.

## Input

Keyboard on `window`, by `event.code`:

- Track held keys for movement and a pressed-once set for jump, fire, enter, next and map.
- Ignore events with meta, ctrl or alt; ignore events from inputs, textareas, selects and contenteditable.
- Space and Enter belong to a focused button, link, summary or dialog; don't take them then.
- `setActive(false)` while paused: every key goes to the page. Clear all held keys on `blur` and on `setActive`.

Pointer on the canvas, with pointer events and capture:

- Left drag looks, right drag steers the hero with the camera, wheel zooms; a press that moves less than ~5 px is a
  click.
- Two pointers are a pinch (zoom by the change in their distance) and never a click.
- A click raycasts in this order: beast → fire; station hit box → walk through it; ground plane → walk there.
- Ignored while paused; drag and zoom ignored in the map view.

## Slide overlay and HUD markers (**fixed**)

- The content bundle is read from `<script type="application/json" id="deck-content">`.
- The open slide's container carries `data-quest-slide`.
- The action bar carries `data-quest-actions`.
- An element whose text is deliberately not from the content (a URL shown as it is, a brand name) carries
  `data-no-i18n`.
- `?quick` skips the intro card. `?lang=<code>` picks the locale. `#<id>` starts at that station's arrival point.
  `?auto` starts attract mode, when it is built.

## `window.quest` (**fixed**, for testing and for the presenter's console)

```js
window.quest = {
  ready: Promise,                       // world built, fonts loaded, first frame drawn
  stations: [{ id, title, guarded, hidden }],   // plain data, deck order, caches last; title in the current locale
  locales: ['en', 'de'],                // from the bundle
  locale(),                             // the current one
  setLocale(code),                      // Promise: HUD, open slide and station labels redrawn
  travelTo(index),                      // fast travel to the arrival point
  clearGuardian(index),                 // send the beast off without a fight
  enter(index),                         // open the slide
  leave(),                              // close it; the station is done
  showMap(isOn),
  settled(),                            // Promise: camera at rest, no transition running, scene runner idle
  state(),                              // { open: index|null, done: [..], sealed: [..], map: bool, complete: bool }
  stats: { fps },                       // rolling average
};
```

`complete` turns true when every station that is not hidden is done. Each command goes through the same code path as
the key or button, so the playthrough tests what the player gets.

## Disposal

Cancel the frame request, disconnect the resize observer, remove every listener, dispose every geometry, material,
texture and render target, then the composer and the renderer. Verify by mounting and unmounting ten times and
watching `renderer.info.memory` stay flat.
