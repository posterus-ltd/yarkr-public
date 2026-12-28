---
name: aaa-game-slice
description: Take a game from first playable prototype to a polished vertical slice, one checked pass at a time - brief, graybox, feel, readability, art, feedback, profiling and playtest, with symptom-to-technique tables for terrain, materials, lighting, water, camera, animation, game feel, enemy AI, audio and performance. Use when building or improving a game in any engine (Three.js, Unity, Unreal, Godot, custom), when asked to make it look or feel AAA, cinematic, polished, juicy or less flat, or when a player misses a turn, controls feel floaty, hits lack impact, the frame rate hitches or a visual change made things worse.
---

# AAA game slice

"Make it look AAA" cannot be built or checked. One moment of play can: *on the first hard left the next gate disappears
against the sunlit cliff; keep the warm sunset, give the gate a dark outer rim and a cyan inner strip, leave exposure
and flight physics alone, and show the approach before and after.* Turn every vague ask into something of that shape.

The goal is a **vertical slice**: a short playable section with representative controls, visuals, sound, UI and a
complete outcome. A slice is not a game. A full production also needs a content pipeline, sustained testing and the
capacity to make many more moments hold up, so say that if the user expects a whole AAA title.

```
1 brief ─▶ 2 inspect ─▶ 3 one pass ─▶ 4 check in play ─▶ 5 checkpoint ─▶ back to 3 ─▶ 6 playtest
```

## 1. Write the brief

Keep it in the project (for example `GAME_BRIEF.md`) and read it at the start of each session. Fill in what the
project and conversation already answer, then ask only for what is missing and would change the work. For an existing
game, ask for a screenshot or short clip with the moment to improve marked.

```text
Game and audience — [genre, player, platform, input devices]
Player fantasy — I want the player to feel [emotion] while [action].
Playable loop — [action] → [decision] → [consequence] → [retry or reward]
Signature moment — [what happens in five seconds of play]
Art direction — [light, palette, shapes, surface detail, one thing to avoid]
Technical baseline — [engine and version, renderer, hardware, resolution, FPS]
Scope — [one location, one mission, one failure state, one ending]
Must preserve — [controls, saves, visual style, dependencies, other constraints]
Evidence — [test route, screenshot angles, measurements, playtest questions]
```

## 2. Inspect before changing

- Find the existing implementation and the smallest change that would improve the signature moment.
- Read the installed engine version, rendering backend, available assets and integrations. A technique the renderer
  does not support is not an option, so flag it and missing assets now.
- Make sure there is a way back (commit, branch or toggle) before the first edit.
- Keep a cheap fallback while testing an expensive effect. In a browser game that might be a sky gradient, distance fog
  and one shadowed sun.

## 3. Work in passes

Do them in this order. Art on top of controls nobody can predict is wasted work.

| Pass | Build | Move on when |
| --- | --- | --- |
| 1. Play | Graybox (a level of simple shapes) with controls, failure and retry | A new player understands the goal and can retry without help |
| 2. Feel | Camera, input response, one satisfying action | Players can predict where they will land, steer or aim |
| 3. Readability | Silhouettes, landmarks, light direction, objective cues | Players can tell where to go at full speed |
| 4. Art | A small set of matching assets, materials and lighting | The most common gameplay view holds up in motion |
| 5. Feedback | Sound, animation, effects, HUD, accessibility settings | Success and failure are distinct with sound off and with reduced motion |
| 6. Delivery | Profiling, quality settings, restart tests, clean build | The packaged slice works on the target device and results are recorded |

Measure performance from pass 1. For an existing game, start at the earliest pass whose "move on when" fails.

Each pass is one change with one check:

1. State the symptom, what must stay the same and how it will be checked.
2. For a visual, feel, system or performance symptom, look it up in [references/techniques.md](references/techniques.md)
   and pick one row.
3. Implement it, with a switch or a commit to compare against.
4. Run the check. Compare under identical conditions: same seed, route, camera, speed and FOV.
5. Keep it if it passes. If it breaks the game, restore the last good version before adding anything else.
6. Report changed files, before/after evidence and **what remains untested**.

Feel, readability and fun need a person playing. Screenshots and automated runs show that something renders and
behaves, not that it feels good, so name what the user has to try and what to watch for.

For a concrete model of pass size and checks, read
[references/threejs-canyon-example.md](references/threejs-canyon-example.md).

**AI-generated assets:** get one representative prop approved in the engine before generating a set. Record its
dimensions, pivot, orientation, palette, texture resolution, collision shape and source, and inspect it beside the
player under the same light. A beautiful isolated render can still be the wrong scale or unreadable at gameplay distance.

## 4. When a pass makes things worse

| Symptom | First experiment |
| --- | --- |
| Screenshot looks great, players miss the turn | Replay at full speed with bloom, blur and shake off. Count how long the exit is visible before the turn |
| Feels slow even at high speed | Add a few close, stationary scale references outside the path. Compare at identical speed and FOV |
| Scene looks washed out | Return to neutral lighting. Check color inputs, exposure and duplicate output transforms before grading |
| Hitches only on first use of an effect | Compare first and second use. Inspect shader compilation, asset decoding and allocations around the event |
| Every retry gets slower | Count live objects, event listeners, active loops and retained resources before and after five retries |
| Fixes keep rewriting working systems | Restore the last good checkpoint. Get a reproduction, a short list of files to touch and one acceptance test |

For a reported bug, collect this first:

```text
Observed — [what happened, where and how often]
Expected — [what the player should see or feel]
Reproduce — [build, device, seed, inputs, timestamp]
Evidence — [clip, screenshot, error or profile]
Preserve — [what already works]
```

Then reproduce it if possible, keep observations apart from hypotheses, run the smallest experiment that separates the
two most likely causes, apply a focused fix, and rerun the reproduction plus one nearby regression test.

## 5. Final playtest

Someone who has never seen the game plays once without coaching. The user watches what they do, then asks:

- What were you trying to do?
- Where did you first feel unsure?
- What caused your last mistake?
- What would you try differently on the next run?

The same behavior can hide different problems. If a player never saw the optional route, improve the approach; if they
saw it and avoided it, look at the reward; if they took it and hit an invisible wall, fix collision.

**Ready to share:**

- [ ] A fresh build launches with clear controls and no missing assets
- [ ] The player can start, finish, fail, pause and retry without reloading
- [ ] The main decision is visible early enough to act on it
- [ ] Critical cues survive muted audio, reduced motion and loss of color information
- [ ] Target device, resolution, performance results and known limitations are recorded
- [ ] Asset sources, usage permissions, credits and placeholder replacements are documented
- [ ] A second person has completed the loop without coaching

Never tick a box or quote a frame rate that was not observed. Mark it untested instead.

**The best next pass comes from watching someone play.** Find the first moment the player's intention and the game's
response diverge, and work on that.
