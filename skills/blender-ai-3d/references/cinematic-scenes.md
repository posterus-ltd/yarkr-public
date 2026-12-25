# Cinematic scenes in Cycles

Worked example used throughout: **a lone traveler in a survival suit, mechanical backpack and weathered cape
crosses huge dunes against the wind at golden hour; a crashed spacecraft lies half buried, machinery pokes through
the sand, monumental ruins rise out of the dust; over-the-shoulder game camera.** Substitute any environment; the four
techniques are the same.

The code uses `bl_util` (`scripts/bl_util.py`) for version-tolerant node sockets: `set_in(node, "Roughness", 0.8)`
tries the name and its known aliases, `link(nt, a, "Color", b, "Base Color")` links by name. Introspect anything not
covered: `print([s.name for s in node.inputs])`.

## Shot list

Write `shot.json` before building, and get the user's sign-off:

```json
{
  "resolution": [2560, 1440], "fps": 60, "frames": [1, 600],
  "lens_mm": 35, "fstop": 4.0, "shutter": 0.5,
  "sun": { "azimuth_deg": 255, "elevation_deg": 7, "angle_deg": 0.55 },
  "wind": { "dir_deg": 70, "speed_ms": 9, "gust_frames": [180, 410] },
  "subject": { "height_m": 1.8, "path": [[0, 0], [14, 22], [30, 41]], "speed_ms": 1.0 },
  "camera": { "offset_m": [0.55, -2.6, 1.65], "look_ahead_m": 6, "spring_hz": 1.2, "noise_deg": 0.25 },
  "landmarks": [
    { "id": "ship", "pos": [-60, 160, -6], "size_m": 140, "buried": 0.35, "frame_third": "left" },
    { "id": "ruins", "pos": [120, 900, 0], "size_m": 260, "haze": "strong" },
    { "id": "machinery", "pos": [8, 40, -1.2], "size_m": 6 }
  ],
  "beats": [1, 150, 300, 450, 600]
}
```

Place the camera and sun first and the landmarks by where they land in the frame (rule of thirds, leading lines
along the dune crests), not by world coordinates you picked at random. The sun goes **behind** the subject, about
150–200° from the camera direction, so the cape and the sand grains get a rim light.

## 1. Procedural sand and terrain

### Large forms: a heightfield mesh

Dunes are asymmetric: a gentle windward slope (5–12°) and a steep slip face at the angle of repose (~32–34°), with
a sharp crest. Generate them in numpy on a grid; it's controllable, and footprints and buried objects can edit it.

```python
import bpy, numpy as np, math
def dune_terrain(name="Terrain", size=2000.0, res=1200, wind_deg=70, wavelength=90.0, height=22.0, seed=3):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=res, y_subdivisions=res, size=size)
    ob = bpy.context.active_object; ob.name = name
    me = ob.data; n = len(me.vertices)
    co = np.empty(n * 3, dtype=np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    x, y = co[:, 0], co[:, 1]
    rng = np.random.default_rng(seed)
    w = math.radians(wind_deg); u = x * math.cos(w) + y * math.sin(w); v = -x * math.sin(w) + y * math.cos(w)
    # domain warp so crests meander (sum of random sines = cheap smooth noise)
    warp = sum(a * np.sin(f * v + p) for a, f, p in zip(rng.uniform(4, 14, 4), rng.uniform(.004, .02, 4), rng.uniform(0, 6.3, 4)))
    t = ((u + warp) / wavelength) % 1.0                      # 0..1 across one dune
    crest = 0.78                                             # windward share of the wavelength
    prof = np.where(t < crest, np.sin(t / crest * math.pi / 2) ** 1.6,      # gentle rise, rounded
                    np.clip(1 - (t - crest) / (1 - crest), 0, 1) ** 0.9)     # steep slip face
    amp = height * (0.6 + 0.4 * np.sin(v * 0.006 + 1.3))     # crest height varies along the ridge
    big = 0.5 * height * np.sin(u * 0.0021) * np.sin(v * 0.0017)             # mega-dune swell
    co[:, 2] = prof * amp + big
    me.vertices.foreach_set("co", co.ravel()); me.update()
    bpy.ops.object.shade_smooth()
    return ob
```

- Resolution: near the camera you need ~5–10 cm per vertex for footprints. Use **two meshes**: a dense "hero patch"
  (60×60 m around the path) and the 2 km grid for the distance, with the same function so they match. Or apply
  Cycles adaptive subdivision on one mesh if your version supports it (in 4.x it's the experimental feature set plus a
  Subdivision modifier with adaptive enabled; check the version before relying on it).
- Check the slip-face angle in numbers: the max slope from face normals should be ≈ 32–34°. Steeper reads as rock.

### Small forms: the sand material

Layer by scale. Every layer is driven by **the same wind direction** as the terrain:

| Layer | Wavelength | Node | Goes to |
| --- | --- | --- | --- |
| Wind ripples | 5–15 cm | Wave (bands) in a coordinate rotated to the wind, distorted by noise | Bump (strength 0.3–0.6, distance 0.01) + displacement near camera |
| Ripple breakup | 0.5–3 m | Noise (scale low) multiplying ripple strength | ripple mask: flat on crests, strong in troughs |
| Grain | < 1 mm | Noise scale ~2000 + Voronoi scale ~3000 | bump (tiny), roughness variation |
| Sparkle | grains | Voronoi distance < threshold → mask | small metallic/specular spots, only visible in backlight |
| Colour | 1–50 m | Noise → ColorRamp between 3 sand tones | Base Color; darker, more saturated in troughs |
| Slope | — | Geometry › Normal Z → ramp | coarser, darker on slip faces |

```python
from bl_util import new_mat, node, link, set_in
def sand_material(wind_deg=70):
    m, nt = new_mat("Sand")
    out, bsdf = nt.nodes["Material Output"], nt.nodes["Principled BSDF"]
    tc = node(nt, "ShaderNodeTexCoord"); mp = node(nt, "ShaderNodeMapping")
    mp.inputs["Rotation"].default_value[2] = math.radians(wind_deg)      # ripples perpendicular to wind
    link(nt, tc, "Object", mp, "Vector")
    wave = node(nt, "ShaderNodeTexWave", wave_type="BANDS", bands_direction="X")
    set_in(wave, "Scale", 9.0); set_in(wave, "Distortion", 4.0); set_in(wave, "Detail", 3.0); set_in(wave, "Detail Scale", 1.5)
    link(nt, mp, "Vector", wave, "Vector")
    breakup = node(nt, "ShaderNodeTexNoise"); set_in(breakup, "Scale", 0.4); link(nt, tc, "Object", breakup, "Vector")
    mul = node(nt, "ShaderNodeMath", operation="MULTIPLY"); link(nt, wave, "Fac", mul, 0); link(nt, breakup, "Fac", mul, 1)
    grain = node(nt, "ShaderNodeTexNoise"); set_in(grain, "Scale", 2000.0); set_in(grain, "Detail", 2.0)
    link(nt, tc, "Object", grain, "Vector")
    add = node(nt, "ShaderNodeMath", operation="MULTIPLY_ADD"); add.inputs[1].default_value = 0.08
    link(nt, grain, "Fac", add, 0); link(nt, mul, "Value", add, 2)
    bump = node(nt, "ShaderNodeBump"); set_in(bump, "Strength", 0.45); set_in(bump, "Distance", 0.01)
    link(nt, add, "Value", bump, "Height"); link(nt, bump, "Normal", bsdf, "Normal")
    tone = node(nt, "ShaderNodeTexNoise"); set_in(tone, "Scale", 0.02); link(nt, tc, "Object", tone, "Vector")
    ramp = node(nt, "ShaderNodeValToRGB"); link(nt, tone, "Fac", ramp, "Fac")
    ramp.color_ramp.elements[0].color = (0.42, 0.25, 0.12, 1); ramp.color_ramp.elements[1].color = (0.78, 0.55, 0.32, 1)
    link(nt, ramp, "Color", bsdf, "Base Color")
    set_in(bsdf, "Roughness", 0.85); set_in(bsdf, "Specular IOR Level", 0.35)
    set_in(bsdf, "Sheen Weight", 0.3)                         # soft grazing glow in backlight
    # sparkle: voronoi grains with small distance → a few glints
    vor = node(nt, "ShaderNodeTexVoronoi"); set_in(vor, "Scale", 2500.0); link(nt, tc, "Object", vor, "Vector")
    lt = node(nt, "ShaderNodeMath", operation="LESS_THAN"); lt.inputs[1].default_value = 0.04
    link(nt, vor, "Distance", lt, 0); link(nt, lt, "Value", bsdf, "Metallic")
    return m
```

Albedo of real sand is 0.3–0.5. Keep base colours in that range or the frame washes out under AgX. Tune ripple scale
against the boot: a ripple crest every 8–12 cm next to a 30 cm boot.

**Rock:** Noise (Ridged or FBM) + Voronoi crackle → ColorRamp for colour and bump, plus a sand-drift mask from the
geometry normal Z (sand on top faces) and an "Ambient Occlusion" node darkening crevices. **Sand-blasted metal:**
metallic 1, roughness 0.45–0.7 from noise, paint layer (metallic 0) masked by a worn-edge mask (Geometry › Pointiness
in Cycles, or bevel-normal difference), rust and dust tinted by the slope. Put them in **one shared "weathering" node group**
so every prop ages the same way.

### Environmental storytelling props

- **Crashed spacecraft:** built in code from parts.json (hull sections, ribs, engine nacelles, torn panels via
  boolean cutters with noise-displaced edges). Sink it 30–40 % into the terrain, tilt it 8–20°, and **raise the
  terrain** around its windward side (a smooth bump added to the heightfield) so sand looks piled against it; a scour
  trough on the lee side. Ribs exposed where the skin is torn give scale.
- **Buried machinery:** 2–5 m objects near the path at the 1/3 or 2/3 line of a beat; half buried, sand in every
  horizontal recess.
- **Monumental ruins:** 150–300 m tall, 500–1000 m away. Simple massive forms read better through haze than detail
  does. Detail them to the scale the haze leaves visible, not more.
- **Scattered rocks:** place with raycasts onto the terrain, random yaw, sink 20–50 % of their height, scale with a
  long-tail distribution (many small, few big), cluster rather than scatter evenly, none on the camera path.

## 2. Volumetric lighting

### Sun and sky

```python
sun = bpy.data.lights.new("Sun", "SUN"); sun.energy = 4.0; sun.angle = math.radians(0.55)
sun_ob = bpy.data.objects.new("Sun", sun); bpy.context.scene.collection.objects.link(sun_ob)
sun_ob.rotation_euler = (math.radians(90 - 7), 0, math.radians(255))   # elevation 7°, azimuth 255°
```

- Elevation 4–12° for golden hour: shadows 5–15× object height. Above ~20° the frame flattens.
- `sun.angle` 0.5–0.6° gives realistic penumbra; 0 looks CG.
- World: a Sky Texture driven by the same sun direction. Its sky models are named differently across versions
  (e.g. `NISHITA` in 4.x); pick with `bl_util.pick_enum(sky, "sky_type", ["NISHITA", "MULTIPLE_SCATTERING", "SINGLE_SCATTERING", "HOSEK_WILKIE"])`
  and set `sun_elevation`/`sun_rotation` to match the lamp. Raise air/dust density for a warmer, hazier horizon.
  Disable the sky's sun disc if the lamp already makes one, or keep both and match intensities.
- An HDRI from the user (or Poly Haven) is an alternative for the sky; then rotate it so its sun matches the lamp.

### Atmosphere: three layers

1. **World volume:** a homogeneous Principled Volume on the World's Volume output. Density 0.0005–0.003, anisotropy
   0.6–0.8 (strong forward scatter = a glow around the backlit sun), colour slightly warm. This gives aerial
   perspective: far ruins fade toward the sky colour.
2. **Ground haze / dust layer:** a big cube (covers the view, 60–150 m tall) with a volume material whose density
   falls off with height: `density = d0 · exp(-z / H)`, H = 8–25 m, d0 = 0.01–0.04, multiplied by a slow noise
   (scale 0.01–0.03) whose Mapping location animates **along the wind vector** (driver: `frame * speed / fps`).
3. **Drifting sand skirt:** a thin volume (0–0.6 m above the terrain, near the camera only) with high-frequency
   streaked noise stretched along the wind (Mapping scale 1 : 0.15 : 1 in wind space), animated fast. Sand
   blowing off the crests sells "strong wind" more than anything else.

```python
def height_fog(nt, d0=0.02, H=15.0, aniso=0.7):
    tc = node(nt, "ShaderNodeTexCoord"); sep = node(nt, "ShaderNodeSeparateXYZ")
    link(nt, tc, "Object", sep, "Vector")
    k = node(nt, "ShaderNodeMath", operation="MULTIPLY"); k.inputs[1].default_value = -1.0 / H
    link(nt, sep, "Z", k, 0)
    e = node(nt, "ShaderNodeMath", operation="EXPONENT"); link(nt, k, "Value", e, 0)
    s = node(nt, "ShaderNodeMath", operation="MULTIPLY"); s.inputs[1].default_value = d0; link(nt, e, "Value", s, 0)
    vol = node(nt, "ShaderNodeVolumePrincipled"); set_in(vol, "Anisotropy", aniso)
    set_in(vol, "Color", (0.95, 0.78, 0.58, 1)); link(nt, s, "Value", vol, "Density")
    return vol   # link vol "Volume" → Material Output "Volume"; the cube's origin at ground level
```

Cycles settings for volumes: `scene.cycles.volume_bounces = 1–2`, `volume_step_rate` 1 for previews, 0.5–1 for final;
`volume_max_steps` ≥ 256 for the big domain. In previews, if the haze is noisy, raise samples; don't lower the density.

### Heat distortion

Cycles can't bend rays through hot air cheaply. Do it in the compositor: a Displace node fed by an animated noise
(small amplitude, 1–3 px, vertical streaks rising), masked to the band near the horizon (use the Mist or Depth pass:
only beyond ~150 m, fading above the horizon line). The compositor API moved between versions (`scene.node_tree` with
`scene.use_nodes` in 4.x; a compositing node group in 5.x). Get the tree with `bl_util.compositor_tree()`. If
the version fights you, apply the warp in post with ffmpeg (`displace` filter) and say so.

## 3. Simulation

### Cloth cape

- Mesh: a separate quad mesh, ~2–4 cm per edge near the shoulders, 4–6 cm at the hem; frayed hem by deleting a few
  faces along the edge with a noise threshold; Solidify (2–4 mm) **after** the cloth in the modifier stack.
- Pin group: vertices along the shoulder line, weight 1 (feathered to 0 over 3–4 rows), and the pin group parented to
  the torso/backpack bones with an Armature modifier **above** Cloth in the stack.
- Settings that hold up in wind (start here, tune by number):
  `quality 10–15`, `mass 0.4–0.6 kg`, `air_damping 1–2`, `tension/compression 15–40`, `shear 5–15`,
  `bending 0.5–2` (heavier canvas: higher), `use_internal_springs off`, self-collision on with distance 3–5 mm,
  collision `distance_min` 5–8 mm. Collision objects: a **simplified** body + backpack proxy (low-poly, hidden from
  render) with a Collision modifier, thickness_outer 0.01–0.02.
- Wind: a Wind force field pointing along shot.json's wind dir with strength animated over the gust frames,
  `noise` 0.5–2; plus a Turbulence field (size 1–3 m, strength 5–15) for flutter. Put them in an effector collection
  and set the cloth's `effector_weights.collection` to it, so the sand particles share the same fields.
- Pre-roll: start the cloth cache 30–60 frames before the shot so the cape is already settled and moving at frame 1.
- Bake: `point_cache.frame_start/end`, then bake with a context override on the object (`bl_util.bake_cloth(ob)`).
  Bake **before** rendering. Check the bake for intersections at the beats and for explosions (max vertex speed).

### Wind-driven sand particles

- Emitter: a thin plane (or the dense hero patch with a vertex-group mask on the crests) upwind of the camera.
  `count` 20k–200k, `lifetime` 60–120 frames, `normal` 0, physics Newtonian, `mass` 0.001, `size` 1–3 mm with random 0.6,
  `effector_weights.gravity` 0.3–0.5 (grains hop, they don't float), effectors = the shared wind collection.
- Render as instances of a tiny low-poly grain (icosphere subdiv 1, sand material, no displacement) via
  `render_type = 'OBJECT'`; motion blur turns them into streaks. Far away, the volume layers do the work instead.
- Saltation look: most grains within 0.5 m of the ground, a few lifted to 2 m during gusts. Check with a side
  render or by sampling particle heights.

### Footprints

Most robust headless method: **stamped decals that appear at the plant frame.**

1. From the baked animation, find plant frames per foot (speed < 0.05 m/frame, height < 0.08 m) and the foot's
   position and yaw at mid-plant.
2. For each, raycast the terrain, add a small subdivided plane (40×20 cm, 64×32) at the hit, aligned to the surface
   normal, with a Shrinkwrap to the terrain and a Displace modifier using a footprint height texture (a procedural
   oval heel + forefoot depression with a raised rim of displaced sand, or an image the user provides). Depth 2–4 cm,
   rim +0.5–1 cm, scuffed edges from noise.
3. Keyframe `hide_render` (and `hide_viewport`) True before the plant frame, False from it on.
4. Material: the sand material with ripples masked off inside the print (darker, coarser, less sparkle).

Alternative: Dynamic Paint (terrain = canvas with a Displace surface, feet proxies = brushes). It's physically nicer
but needs a dense mesh along the path, a bake with a context override and more memory. Use it only on the hero patch.

## 4. Cinematic camera

Use `scripts/camera_rig.py`. It samples the subject every frame and bakes keyframes:

- **Desired position** = subject root + its heading rotated `offset_m` (right shoulder 0.4–0.7 m, behind 2.2–3.2 m,
  up 1.5–1.8 m).
- **Look target** = head + `look_ahead_m` along the heading, slightly toward the frame-left landmark.
- **Inertia:** each frame, position and target follow their desired values through a critically damped spring
  (`spring_hz` 0.8–1.5). It lags on turns, eases at starts and stops, and never jerks.
- **Collision:** raycast from the head to the desired camera position. If the dune is in between, pull in to 90 % of the hit.
  The camera keeps ≥ 0.4 m above the terrain.
- **Handheld:** low-frequency rotation noise (2–3 octaves, 0.15–0.35°, 0.3–1.2 Hz). Gusts add a bit more.
  Horizon roll stays < 0.5°.
- **Lens:** 32–40 mm on a 36 mm sensor, `dof.use_dof`, focus on the subject (focus object = the head empty),
  f/2.8–5.6. Motion blur on with `shutter` 0.5 (180°).

Check in numbers: max angular acceleration per frame (spikes = jerk), the subject's screen position (should stay
within ±5 % of the frame-third it was placed on), and no frame where the terrain is closer than 0.4 m to the lens.

## 5. Render settings

```python
from bl_util import use_gpu, pick_enum
s = bpy.context.scene; c = s.cycles
s.render.engine = "CYCLES"; use_gpu()                     # METAL / OPTIX / CUDA / HIP / ONEAPI, whatever exists
s.render.resolution_x, s.render.resolution_y = 2560, 1440; s.render.resolution_percentage = 100
s.render.fps = 60; s.render.fps_base = 1
s.view_settings.view_transform = "AgX"
pick_enum(s.view_settings, "look", ["AgX - Medium High Contrast", "AgX - Base Contrast", "None"])
c.use_adaptive_sampling = True; c.adaptive_threshold = 0.01; c.samples = 512; c.adaptive_min_samples = 64
c.use_denoising = True; pick_enum(c, "denoiser", ["OPENIMAGEDENOISE"])
c.max_bounces = 8; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.volume_bounces = 2; c.transparent_max_bounces = 8
c.caustics_reflective = c.caustics_refractive = False; c.blur_glossy = 1.0
s.render.use_motion_blur = True; s.render.motion_blur_shutter = 0.5
s.render.use_persistent_data = True                      # keeps BVH between frames of an animation
s.render.use_stamp = False                               # no text in frame
s.render.film_transparent = False
s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_depth = "16"
```

- **Previews:** 960×540 (resolution_percentage 37.5), 32–64 samples, denoise on, volume_step_rate 2. Same camera, same frames.
- **Motion previews:** Workbench or EEVEE at 25 % and 30 fps to judge foot slide, cloth and camera. It's fast and lighting isn't the point.
- **Final:** frames to PNG 16-bit (or EXR), then encode:
  `ffmpeg -framerate 60 -i frames/f_%04d.png -c:v libx265 -crf 14 -preset slow -pix_fmt yuv420p10le -tag:v hvc1 out.mp4`
  (or libx264 `-crf 16 -pix_fmt yuv420p` for compatibility).
- **Time budget:** render one final-quality frame per beat first and multiply. Report seconds/frame × frames to the
  user before the full render, and offer the cheaper options: fewer frames (shorter shot or 30 fps), lower resolution,
  fewer samples with stronger denoise, or a render farm.

## Iteration loop for a scene

1. Grey pass: terrain, primitives in place of props and character, sun, camera path. Stills at each beat →
   composition and scale check.
2. Materials pass → stills (sand close-up crop at 100 % too).
3. Atmosphere pass → stills; measure exposure and far-landmark contrast.
4. Character + mocap + cloth + particles → motion preview; measure foot slide, cloth intersections, camera jerk.
5. Critic round (max 3) on stills + motion preview.
6. One final-quality frame per beat → user sign-off → full render.
