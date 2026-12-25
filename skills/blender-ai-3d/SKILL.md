---
name: blender-ai-3d
description: Drive Blender from an AI coding agent (any model, any harness) to build 3D props, characters and photoreal cinematic scenes with Python - live over an MCP bridge or headless from scripts. Covers setup, a rules file the agent reads before every build, measurable references, parts lists before geometry, one part per round, numeric render checks and a fresh-eyes critic, plus recipes for procedural materials (sand, rock, metal), volumetric lighting, cloth simulation, mocap with IK and a smoothed cinematic camera in Cycles. Use when asked to model, texture, rig, animate or render anything in Blender with AI, to turn a picture or prompt into a 3D model or scene, or when results look like toy robots, floating boxes or flat diagrams.
---

# Blender with an AI agent

An agent writes Python (`bpy`), Blender runs it, and nobody touches the viewport. This works with any agent that can run
a shell command or call an MCP tool. The quality does not come from the prompt. It comes from four things:

1. **A rules file** the agent reads before every build (units, budgets, checks, when to stop).
2. **A reference that can be measured**: orthographic views or written dimensions, not one perspective picture.
3. **Numbers before geometry**: a parts list, signed off, before the first vertex.
4. **A render loop that measures**: render, compare in numbers, fix, max 3 rounds; a separate critic grades.

```
1 pick route ─▶ 2 connect ─▶ 3 rules file ─▶ 4 measurable reference ─▶ 5 parts / shot list
            ─▶ 6 build one part per round ─▶ 7 render + measure ─▶ 8 critic ─▶ 9 assemble ─▶ 10 final render
```

## 1. Pick the route by the object

| Object | Route | Why |
| --- | --- | --- |
| Anything you could measure with a ruler: crates, weapons, furniture, buildings, vehicles, machinery, ruins | **Code**: bmesh, modifiers, geometry nodes | exact sizes, low triangle count, every part editable by number |
| Anything you'd have to sculpt: people, animals, creatures, faces | **Generator** (an image-to-3D model run locally or a hosted service) or the user's asset, then Blender for cleanup, rig, weights, animation | organic shapes built in code always come out as toy robots |
| Terrain, sand, rock, clouds, water, dust | **Procedural**: heightfields, noise shader networks, volumes | infinite detail at no texture cost |
| Motion of people | **Motion capture** (FBX/BVH the user supplies or a free library), retargeted, feet fixed with IK | hand-keyed walks read as robotic |
| Cloth, hair, sand grains, smoke | **Simulation**, baked before rendering | physics sells realism more than polygons do |

Say which route each element takes before building. If the request needs a character and there's no asset or
generator, say that what you build in code will be a stand-in, and offer the user a choice. Don't pass it off as final.

## 2. Connect the agent to Blender

Two ways; most good workflows use both: explore live, then freeze what works into scripts. Details, ports and
troubleshooting are in [references/setup.md](references/setup.md).

- **Live (MCP).** An add-on inside a running Blender opens a local port; the agent sends Python into the open scene and
  can screenshot the viewport. Best for exploring, fixing a scene and learning. Blender Lab ships an official MCP
  server (Blender 5.1+); the community `mcp-for-blender` server works with older versions and adds asset-library hooks.
  Both use port 9876, so run only one.
- **Headless (scripts).** The agent writes `.py` files and runs `blender -b --factory-startup --python build.py`. It's
  repeatable, diffable, cheaper in tokens, and the only sane way to render animation. Use this for anything you'll rerun.

Test a live connection read-only first: *"List every object with its type and dimensions. Screenshot the viewport.
Change nothing."*

## 3. Write the rules file first

Put this in the project's agent instructions file (`AGENTS.md`, `CLAUDE.md`, `.cursorrules`, whatever the harness
reads). Fill in the brackets with the user:

```markdown
# 3D build rules
- Blender binary: [/Applications/Blender.app/Contents/MacOS/Blender]. Run: blender -b --factory-startup --python <step>.py
- Every step is its own .py file under build/. Never edit a .blend by hand; the .blend is an output.
- Units: metres. Z up. Forward is -Y. Origin at the base centre of each prop.
- Budget: [2,000] tris per prop, [3] materials per prop. Bevel hard edges. Apply modifiers before export.
- After every change: render the same view as the reference, side by side with it, and open the PNG.
- Compare in numbers (cm, ratios, pixel density), never "looks good".
- Max 3 fix rounds per part, then stop and show me.
- No final-quality render until I say yes.
- When I correct you, add the correction to this file.
```

The last line is the one that pays off over time: by the fifth build the agent stops repeating the mistakes of the first.

## 4. Make a reference the agent can measure

Most floating, misaligned parts come from a perspective reference. The agent can look at it but can't measure it,
so it guesses. Ask an image model for:

```
Orthographic [front|side|top] view of [object], perfectly flat, no perspective.
White background, flat colours, no shadows. Same scale as the other views. Nothing cropped. One view per file.
```

Where a dimension is missing, write it down in words ("the handle is 4 cm wide"). For **scenes**, the reference is a
mood frame plus a shot list (step 5) with numbers: sun elevation, camera height, lens, distances to landmarks.

## 5. Numbers before geometry

**Props:** before modelling, the agent reads the views and writes `parts.json`: every part with start and end along
the length, height, width (cm), colour/material, and the parent it attaches to. The user OKs it. A wrong number costs
one line here and a rebuild later.

**Scenes:** write `shot.json` instead: frame range, fps, resolution, lens, camera path keyframes, sun azimuth and
elevation, wind direction and speed, and every landmark with position, size and distance from the camera. Template in
[references/cinematic-scenes.md](references/cinematic-scenes.md#shot-list).

## 6. Build one part per round

```
Build part "<name>" from parts.json with bmesh in build/part_<name>.py.
Trace its outline from side.png, extrude to its width, bevel.
Render it next to the reference and list the differences in cm. Fix and rerender, max 3 rounds.
```

- **Start a fresh session for each part.** If one prompt builds the whole prop, every fix re-renders everything and the context fills with images.
- Give simple parts to a fast, cheap model. Give outlines, joints and long plans to the strongest reasoning model
  available. A good split is a strong model that plans and checks and a fast model that builds.
- Grey boxes first, then the shapes, then materials, then lighting. Don't do materials until the shapes pass.

## 7. Measure, don't eyeball

A model grading its own render will call a white diagram beautiful. Make it count:

| Check | How | Fail when |
| --- | --- | --- |
| Proportions | measure ratios on the reference first (head = 0.44 of length), then on the render | off by > 5 % |
| Density / detail | share of dark pixels inside the object's bounding box, render vs reference (`scripts/measure.py density`) | ratio < 0.8 |
| Gaps | distance between every part and its parent (`bl_util.part_gaps`) | > 0 mm (or interpenetration) |
| Budget | total tris, material count | over the rules file |
| Size | bounding box vs parts.json | off by > 1 cm |
| Exposure (scenes) | histogram: clipped highlights and crushed blacks (`scripts/measure.py exposure`) | > 0.5 % clipped outside the sun disc |
| Motion (animation) | foot slide per planted frame, cloth intersections, camera jerk (`bl_util.foot_slide`) | slide > 1 cm, jerk spikes |

Every fix that works can be written as a sentence with a number in it. "Make it better" doesn't count.

## 8. A critic that hasn't seen the build

The builder never grades its own work. A fresh session, subagent or second model gets only the renders, the
reference and the rules file, and returns **at most 5 problems, each with a numeric fix** ("rock scale 3x too small
next to the 1.8 m figure; scale ×3"). The builder applies them and the critic rounds count toward the max 3.
Prompt in [references/critic-loop.md](references/critic-loop.md).

## 9. Assemble and check

Gap between every part and its parent = 0, total tris, bounding size vs parts.json, renders from front, side and 3/4.
For scenes, render stills at the key frames (first, middle, last, every beat in shot.json) at preview quality, plus
a low-res motion preview, before any final render.

## 10. Final render only on a yes

Estimate the cost first: frames × seconds per frame. A 10 s shot at 60 fps is 600 frames, and at 2560×1440 in
Cycles that's hours to days on one GPU. Tell the user the estimate and get a yes. Render to an image sequence (PNG or
EXR) and encode with ffmpeg, so a crash costs one frame and not the whole file.

## Characters: generator in, Blender out

Full checklist in [references/characters.md](references/characters.md). In short:

- **Turnaround sheet:** front, side and back, orthographic, A-pose, empty hands (anything held melts into the mesh).
  Put each view in its own slot; a side view in the back slot gives the character a second face.
- **Clean before any bone:** face -Y, feet on Z=0, merge by distance, fix normals, decimate a copy to budget and bake the colour onto it.
- **Split the fused blob** into parts: head, torso, arms, clothing, cape.
- **Joints** from a grid render go into `joints.json`, then bones. Mixamo-style bone names let game engines and mocap map the rig automatically.
- **Weights by rules:** torso and coat get 0 on the arm bones, hands get 100 % on the hand bones. This is what stops clothes stretching when an arm goes up.
- Animate on one rest pose. Check foot slide and loop seams in numbers, then export FBX.

## Cinematic scenes (photoreal, Cycles)

The prompt that produces something like *"lone traveler crossing giant dunes at golden hour, cape in the wind,
crashed ship half buried, ruins in the haze"* works because it names four techniques. Each has a full recipe with
code in [references/cinematic-scenes.md](references/cinematic-scenes.md):

1. **Procedural materials**: dune heightfield with a gentle windward side and a ~32° slip face, wind ripples from
   wave + noise as bump, grain sparkle from voronoi, wet/dark troughs, PBR rock, sand-blasted metal.
2. **Volumetric lighting**: low sun (5–12°) backlighting the subject, a thin world volume with forward
   scattering (anisotropy 0.6–0.8), a height-falloff haze layer, aerial perspective that fades the far landmarks.
3. **Simulation**: cloth cape pinned at the shoulders and driven by a wind + turbulence field, blowing sand
   particles and a drifting volume skirt on the same wind vector, footprints stamped where the feet plant.
4. **Cinematic camera**: an over-the-shoulder rig sampled every frame, smoothed with a critically damped spring
   (inertia), slight lag on turns, low-amplitude handheld noise, a real lens and depth of field, motion blur.

Render defaults: Cycles on the GPU, AgX view transform, adaptive sampling, OpenImageDenoise, motion blur at a 180°
shutter, no stamp/text/overlays. Settings by version are in the reference.

**Inspired-by requests.** Match the *mood* the user names (palette, scale, lighting, pacing). Don't reproduce a
franchise's characters, costumes, vehicles, creatures or logos. Design original equivalents and say so.

## Scripts

- [scripts/bl_util.py](scripts/bl_util.py): import it at the top of every build step. Handles version-tolerant socket and enum
  setting (Blender 4.x and 5.x renamed many), clean scene, GPU setup, compositor access, raycast to the ground,
  part gaps, foot-slide measurement and a preview/final render switch.
- [scripts/camera_rig.py](scripts/camera_rig.py): bakes a smoothed over-the-shoulder camera from a target's motion.
- [scripts/test_renders.sh](scripts/test_renders.sh): renders preview stills at given frames plus a contact sheet.
- [scripts/measure.py](scripts/measure.py): pixel density, proportions and exposure checks on renders (Python + Pillow).

Copy them into the project's `build/` folder. Run `blender -b --factory-startup --python build/00_all.py -- --preview`.

## Safety and hygiene

- A live MCP bridge runs model-written code in Blender with no sandbox. Work on a copy of any .blend you care about
  and commit or back up before big requests.
- Keep API keys for generators or asset services in environment variables, never in chat or scripts.
- If an import or bake "times out", check the scene before retrying. It usually finished, and a retry makes a duplicate.
- Bake simulations (cloth, particles, dynamic paint) before rendering. Frames rendered out of order give wrong sim results.

## When it breaks

| Symptom | Cause → fix |
| --- | --- |
| Parts float or don't meet | perspective reference → orthographic views + parts.json (4, 5) |
| Session/context limit on one prop | whole prop in one prompt → one part per round (6) |
| Character looks like a toy robot | organic shape built in code → generator route (1) |
| Second face on the back of the head | view in the wrong turnaround slot |
| Clothes stretch when the arm lifts | coat weighted to arm bones → weights by rules |
| "Connection refused" on 9876 | bridge server not running, or two add-ons fighting for the port |
| `KeyError` on a node socket | socket renamed between versions → `bl_util.set_in` |
| Scene looks like a CG demo | no atmosphere, sun too high, no scale cue → cinematic reference checklist |
| Sand looks like plastic | no micro-ripples/sparkle, roughness too low → sand recipe |
| Cape jitters or explodes | collision too thin, too few quality steps, cache not baked → cloth section |
| Feet slide on the dunes | mocap not grounded → IK to raycast footfalls, measure slide |
