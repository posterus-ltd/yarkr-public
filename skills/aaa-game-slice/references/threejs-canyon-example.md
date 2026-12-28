# Worked example: canyon jet time trial in Three.js

A full run of the passes on one browser game. Use it as a model for how small a pass is and how concrete its check is,
also for other genres and engines. The performance numbers are design targets, not benchmark results.

**Creative brief.** Race through six gates in a sandstone canyon. At gate three, choose between a tight arch and a longer outside turn. Both routes meet at gate four. The signature moment is clearing the arch under boost and seeing the finish ridge open up ahead.

**Art direction.** Warm rock, cool haze, dark aircraft and luminous cyan gates. Reserve cyan for navigation. Use shape and numbering as redundant cues. Keep the horizon steady enough to read the next turn.

**Example target.** A 45–60 second clean run at 1920 × 1080 and 60 FPS on a named test laptop. Record the actual device, browser and render resolution before claiming a result. These are design targets, not benchmark results.

Treat each prompt below as the spec for one pass, in order, in the same project. Run its check before starting the next,
and keep the change only if it passes. If the user wants to drive, give them the prompts one at a time.

## Prompt 1 — Make the whole run playable

> Inspect the Three.js project and preserve its build setup. If empty, create a minimal runnable project with a pinned Three.js version and run instructions. Use primitive shapes for a jet, a canyon floor, walls and six numbered gates. Add keyboard steering, pitch, boost, a timer, pause and resume, crash, finish and one-key retry. Show controls before the timer starts. Count only forward crossings through the active ring. Check the movement segment against the gate plane so a fast jet cannot skip through it between frames. Keep one animation loop across retries. Skip decorative effects.

**Check** — Fly through a gate backward, miss it, then cross correctly under boost. Only the last crossing should count. Retry five times and verify that the timer and controls still behave the same way.

## Prompt 2 — Make steering predictable

> Separate simulation from rendering. Use a fixed simulation step with bounded catch-up and interpolate the displayed pose. Add a damped chase camera with forward look-ahead and less roll than the aircraft. Keep the jet below screen center. Expose steering response, camera damping and look-ahead as named settings. Keep the current course unchanged.

**Check** — Replay the same timed steering inputs at 30 and 60 render FPS. Compare the flight paths and gate order. After releasing a hard turn, check that camera overshoot does not hide the next gate.

## Prompt 3 — Give the player a meaningful choice

> Block out a short, narrow arch route and a longer, wider route between gates three and four. Make both exits visible before the player must commit. Use simple collision shapes matching the opening. Add split times at gates three and four and a debug view of the collision geometry. Preserve gate order and controls.

**Check** — Fly both lines. The arch should save measurable time on a clean run. If everyone takes the same route, ask what they saw before changing the difficulty.

## Prompt 4 — Sculpt the canyon around the flight path

> Preserve the flown routes as protected corridors. Generate seeded ridged terrain outside them, with subtle domain warping. Keep the arch authored. Use the same terrain surface for visible geometry and collision or document and visualize any approximation. Add a debug overlay for the seed and route bounds. Leave lighting unchanged.

**Check** — Repeat both routes with the same seed. Inspect the arch, cliff edges and respawn point for invisible collisions. Save three comparison views at the start, arch entrance and exit.

## Prompt 5 — Establish light and depth

> Add one low directional sun, soft sky fill and distance haze. Set a fixed exposure and one tone-mapping step appropriate to the existing renderer. Keep cyan navigation cues distinct against both bright rock and deep shade. Add a bounded shadow region around the playable action. Provide a shadow toggle and capture the three saved views if possible.

**Check** — Shrink each view to a thumbnail. Can you point to the active gate and tell which ridge is closer? Fix silhouettes or light direction before increasing shadow resolution.

## Prompt 6 — Add scale and material detail

> Give the cliffs rough sandstone and the jet painted metal using compatible PBR materials. Blend rock and sand by slope. Use triplanar sampling only where cliff stretching is visible. Place instanced boulders in clusters outside the protected corridors. Use original or supplied assets and list any placeholders. Keep a switch for the previous simple materials.

**Check** — Compare the arch entrance at speed and in a still. Look for tiling, texture crawl and boulders intruding into the route. Record the frame-time change.

## Prompt 7 — Make boost feel powerful

> Keep acceleration and top speed unchanged. Tie a short exhaust trail, engine pitch rise and restrained FOV change to the existing boost state. Give gate crossings a separate confirmation sound and a brief HUD pulse. Add mute and reduced-motion controls. Start audio after a user action and clear all temporary effects on restart.

**Check** — Try boost with sound muted, then with reduced motion enabled. Make sure the player can still identify boost state, gate success and a missed gate.

## Prompt 8 — Profile and ship the slice

> Run the same route from a clean start and again after warm-up. Record the device, browser, drawing-buffer size, frame intervals, draw calls and triangle counts where available. Report median and 95th-percentile frame intervals and identify the worst visible hitch. Compare shadows on and off, then simple and detailed materials. Change one measured bottleneck. Retest both routes, five retries, resize, tab switching and a clean production build. Return run instructions and mark unavailable measurements as untested.

**Check** — At 60 FPS the frame interval is about **16.7 ms**. A 95th percentile of 24 ms means roughly one frame in twenty took 24 ms or longer. Inspect where those slow frames cluster. Browser frame intervals measure pacing and do not isolate GPU time.
