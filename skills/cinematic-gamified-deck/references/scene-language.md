# Scene language

A scene file says **what stands where and what happens when**, in plain data that reads top to bottom. The engine
knows how to walk, fight and draw; it knows nothing about this talk. Everything particular to the talk's world is in
`scenes/`, so changing the staging is editing a scene, not finding the place in the engine.

```
scenes/
  world.scene.js        # the place, the road, the cast, the default station, the ending
  thanks.scene.js       # one station that differs from the default (named after its section id)
```

Scene files are `.js` modules with one default export (comments and shared constants are worth it), or `.json`.
Either way they are **data**: no functions, no three.js, no imports except other scene data, no text. A sentence on
screen is a `text` key into `ui.json`; a colour is the name of a design token.

## The world scene

```js
// scenes/world.scene.js
export default {
  world: {
    ground: { kind: 'tiles', size: [360, 180], seed: 7 },
    palette: { sky: 'ink-900', ground: 'ink-700', road: 'line', magic: 'mint-400' },
    fog: { onFoot: 0.012, aloft: 0.002 },
    // The road in talk order. Stations are spread evenly along it; no hairpins.
    road: [
      { name: 'san-francisco', at: [-122, 37] },
      { name: 'london', at: [0, 51] },
      { name: 'sydney', at: [151, -33] },
    ],
    // Hidden stations are placed by hand, off the road.
    caches: { sources: { at: [29, 12], facing: 'north' } },
  },

  cast: {
    hero: { kind: 'mage', health: 5, runSpeed: 9, fireCooldown: 0.3, fireRange: 22 },
    guardians: {
      beast: { kind: 'drake', name: 'guardian.drake', health: 5, attack: { kind: 'ground', telegraph: 0.6, every: 2.4 } },
      boss: { kind: 'elder-dragon', name: 'guardian.hoarder', health: 12, attack: { kind: 'aimed', telegraph: 0.8, every: 1.8 } },
    },
  },

  // What every station is and does, unless its own scene says otherwise.
  station: {
    build: { kind: 'portal', width: 6 },
    on: {
      approach: [{ do: 'hud.prompt', text: 'prompt.walk' }],
      sealed: [{ do: 'hud.prompt', text: 'prompt.sealed' }, { do: 'camera.frame', subject: 'guardian' }],
      cleared: [
        { do: 'burst', from: 'guardian', colour: 'magic' },
        { do: 'station.open' },
        { do: 'hud.toast', text: 'toast.cleared' },
      ],
      enter: [{ do: 'slide.open', from: 'gate' }],
      done: [{ do: 'progress.spread', from: 'gate', radius: 40, seconds: 1.5 }],
    },
  },

  on: {
    start: [{ do: 'hud.card', text: 'intro' }],
    complete: [
      { do: 'progress.spread', from: 'world', seconds: 4 },
      { do: 'camera.rise', seconds: 6 },
      { do: 'hud.card', text: 'credits' },
    ],
  },
};
```

## A station scene

Only stations that differ get a file. It states the difference and nothing else:

```js
// scenes/thanks.scene.js: the last station. The boss gets an entrance and the last hit gets slow motion.
export default {
  station: 'thanks',
  build: { kind: 'portal', width: 9 },
  on: {
    sealed: [
      { do: 'input.lock' },
      { do: 'hud.letterbox', show: true },
      { do: 'camera.sweep', around: 'guardian', seconds: 2 },
      { do: 'hud.card', text: 'guardian.hoarder', seconds: 1.5 },
      { do: 'hud.letterbox', show: false },
      { do: 'input.unlock' },
      { do: 'default' },
    ],
    lastHit: [
      { do: 'together', steps: [
        { do: 'time.scale', to: 0.25, seconds: 1 },
        { do: 'camera.push', towards: 'guardian', seconds: 1 },
      ] },
    ],
  },
};
```

Merging: `build` is merged key by key over the default; each list under `on` **replaces** the default list for that
trigger. The step `{ do: 'default' }` runs the default list at that point, so a station can add to it without
copying it.

## Triggers

Triggers are the quest's domain events (see [world-contract.md](world-contract.md)); a scene never invents one.

| Trigger | Fires when | Per station |
| --- | --- | --- |
| `start` | The world is built and the intro may show | world |
| `approach` | The hero comes within reach of an open station | each time |
| `sealed` | The hero comes within reach of a sealed station; the fight begins | first time |
| `lastHit` | The hit that empties the guardian's health lands | once |
| `cleared` | The guardian is gone, by a fight or by an escape hatch | once |
| `enter` | The hero walks through, or the slide is opened another way | each time |
| `done` | The slide was seen and left for the first time | once |
| `complete` | Every station on the road is done | world, once |

## Steps

A step list runs in order; each step finishes before the next starts. A step is `{ do: '<verb>', …arguments }`.

| Verb | Arguments | Does |
| --- | --- | --- |
| `wait` | `seconds` | Nothing, for that long |
| `together` | `steps` | Runs the steps side by side; finishes with the slowest |
| `default` | | Runs the default list for this trigger |
| `input.lock` / `input.unlock` | | Takes the controls for a cutscene and gives them back |
| `time.scale` | `to`, `seconds` | Slows or speeds the world, then returns to 1 |
| `camera.frame` | `subject` | Tells the rig what the shot must hold while the hero keeps control |
| `camera.sweep` | `around`, `seconds` | An orbit past the subject and back to the hero |
| `camera.push` | `towards`, `seconds` | Moves in on the subject |
| `camera.rise` | `seconds` | Goes up to the map view |
| `camera.shake` | `strength` | One jolt |
| `burst` | `from`, `colour`, `size` | Particles from a subject |
| `progress.spread` | `from`, `radius`, `seconds` | The progress device grows outward |
| `station.open` | | The gate's surface goes from solid to passable |
| `slide.open` | `from` | Opens the slide overlay out of the subject's rectangle on screen |
| `hud.prompt` / `hud.toast` / `hud.card` | `text`, `seconds` | Shows a text from `ui.json` |
| `hud.letterbox` | `show` | The two bars of a cutscene |
| `sound.play` | `voice` | One of the WebAudio voices, when sound is built |

Subjects (`subject`, `around`, `towards`, `from`) are names, resolved when the step runs: `hero`, `gate`, `guardian`,
`station` (gate and guardian together), `road`, `world`, or the name of a road point. Positions in a scene are named
anchors or road points; raw coordinates appear only in `world.road` and `world.caches`.

`text` values are templates; the runner fills `{title}`, `{guardian}`, `{done}`, `{total}` and `{count}` from the
station and the quest.

Add a verb when a scene needs a sentence the table cannot say, never a flag on an existing verb for one station.
Keep the vocabulary small: two dozen verbs stage a whole talk.

## Rules for scene files

- **Readable aloud.** Someone who has not seen the engine can say what happens at the station. If a list needs a
  comment to be understood, the verbs are wrong.
- **All tuning lives here.** Health, speeds, radii, durations and cooldowns are scene values with a unit in the name
  or implied by the table (seconds, world units). The engine has no magic numbers about this talk.
- **No text and no colours by value.** Text keys and token names only, so translation and rebranding never touch a
  scene.
- **Seconds, not frames.** And every list must still make sense when skipped to its end.
- **One mechanic.** The guardians' `attack` picks from what the engine implements; a scene cannot script a new kind
  of fight.

## How the engine runs a scene

Three small parts, in the `staging` module, none of which imports three.js or touches the DOM:

1. **Resolve.** At load, merge each station scene over the default, check every step's verb against the registry and
   its arguments against the verb's schema, and check every subject and text key. A mistake in a scene stops the load
   with the file, the trigger and the step named; it never surfaces in the middle of a talk.
2. **Registry.** `verbs.register(name, { schema, run })`. The world registers the camera, effect and time verbs, the
   HUD registers the `hud.*` and `slide.*` verbs, the runner brings `wait`, `together` and `default`. A verb is one
   small file: `run(step, context) → { finished: Promise, finish() }`.
3. **Runner.** Subscribes to the quest's events. For each event it picks the station's list and runs the steps in
   order on the world's clock (so pausing pauses the scene and `time.scale` scales it). `finish()` jumps a step to its
   end state: any key during a locked cutscene finishes the whole list, and the playthrough's `settled()` waits for
   the runner to be idle.

Because a list is data, the same runner plays attract mode (a list that walks, fights, opens and leaves every
station) and the boss entrance, and a new signature moment is usually a new list, not new engine code.
