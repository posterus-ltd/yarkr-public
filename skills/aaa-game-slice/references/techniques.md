# Techniques by symptom

Find the symptom seen in the build, pick **one** row, and pair it with a check. The rows are options, not a
checklist: several solve overlapping problems. The **bold terms** are the vocabulary to search docs and code for.

- [Terrain and world](#terrain-and-world)
- [Materials and asset consistency](#materials-and-asset-consistency)
- [Lighting](#lighting)
- [Atmosphere and weather](#atmosphere-and-weather)
- [Water](#water)
- [Camera and post-processing](#camera-and-post-processing)
- [Characters and animation](#characters-and-animation)
- [Game feel](#game-feel)
- [Enemy AI and gameplay systems](#enemy-ai-and-gameplay-systems)
- [Audio](#audio)
- [Performance and scale](#performance-and-scale)

## Terrain and world

| What you see | What to ask for |
| --- | --- |
| The landscape looks like evenly spaced bumps | Use **fractal Brownian motion (fBm)** for broad hills and **ridged multifractal noise** along mountain spines. Keep the main route hand-shaped. |
| Ridges follow an obvious grid | Add low-frequency **domain warping** to bend the terrain pattern. Hold the seed fixed for comparisons. |
| Slopes lack drainage or rubble | Bake **hydraulic erosion** for channels and **thermal erosion** for loose slopes. Inspect the result around roads and spawn points. |
| Cliff textures stretch or snow covers vertical walls | Use **triplanar mapping** on steep faces and **splat mapping** to blend materials by slope, height and a breakup mask. |
| Trees form a uniform carpet | Use habitat masks for clusters and clearings, **Poisson disk sampling** for minimum spacing and **GPU instancing** for repeated meshes. |
| A city feels random and hard to navigate | Lay out major roads and landmarks first. Use **procedural generation** or **wave function collapse** for compatible local tiles. Test route connectivity separately. |

## Materials and asset consistency

| What you see | What to ask for |
| --- | --- |
| Stone, paint and metal all look like plastic | Use **physically based rendering (PBR)**. Check base color, roughness, metalness and normals under neutral light. Use ambient occlusion (AO) sparingly in crevices. |
| Walls look flat up close | Add **detail normals** first. Try **parallax occlusion mapping** on deep brickwork viewed up close. Model edges that change the silhouette. |
| A repeated pattern gives away the terrain scale | Layer broad color variation over fine detail. Try **texture bombing** to vary repeated patches. Check for seams and excessive sampling cost. |
| Every asset looks factory-new | Place **decals**, **edge wear** and **grime masks** where hands, wheels, water or heat would leave marks. |
| Skin, leaves or wax look opaque | Try **subsurface scattering** for skin or wax and thin-surface **transmission** for backlit leaves. |
| Painted or brushed surfaces lack character | Use **clear coat** for a second glossy layer on paint and **anisotropy** for directional highlights on brushed metal or hair. |

**For AI-generated assets**, approve one representative prop in the engine before generating a set. Record its dimensions, pivot, orientation, palette, texture resolution, collision shape and source. Inspect it beside the player under the same light. A beautiful isolated render can still be the wrong scale or read poorly at gameplay distance.

## Lighting

| What you see | What to ask for |
| --- | --- |
| Shadowed areas go black | Add **image-based lighting** from an HDR environment for broad fill and reflections. Use baked or dynamic **global illumination** for light bouncing between surfaces. |
| Objects float or distant shadows shimmer | Fit the shadow range to the playable area. Try **cascaded shadow maps** for a large outdoor view and **contact shadows** for small gaps. |
| Corners lack depth | Test **SSAO** or **GTAO** for subtle local darkening. Toggle it off to check for halos and double-darkened creases. |
| Wet surfaces lose reflections at the screen edge | Give **screen-space reflections** an environment or probe fallback. Consider **ray-traced reflections** where supported and affordable. |
| Neon looks bright but the nearby wall stays dark | Pair **emissive materials** with a local light or a GI solution that picks up emission. Use **area lights** for broad sources where supported. |

## Atmosphere and weather

| What you see | What to ask for |
| --- | --- |
| Mountains blend into one flat backdrop | Start with **distance fog**. Use **Rayleigh and Mie scattering** for a sky and haze that respond to sun direction. |
| A shaft of sunlight needs to reveal a path | Place **volumetric fog** where light and shadow cut through it. Check the objective against the brightest part of the beam. |
| Clouds look flat during flight | Use distant cloud layers for the horizon. Reserve **raymarched volumetric clouds** for close passes or flying through them. |
| Rain feels pasted on | Drive **wetness**, roughness, puddles, spray and sound from a shared weather value. Test **day–night** transitions at the darkest playable hour. |

## Water

| What you see | What to ask for |
| --- | --- |
| The surface moves but its outline stays flat | Displace the mesh with **Gerstner waves** for controllable swells. Consider an **FFT ocean** for a broad spectrum of open-water waves. |
| Water looks like blue glass everywhere | Use **Fresnel reflection** at grazing angles, **refraction** for visible submerged objects and **depth absorption** to tint longer paths through water. |
| The shoreline feels disconnected | Add **shoreline foam** at breaking waves and **caustics** on shallow submerged surfaces. Check whether foam follows the moving waterline. |

## Camera and post-processing

| What you see | What to ask for |
| --- | --- |
| Bright skies lose all color | Set a stable exposure, then compare **ACES-style** and **AgX tone mapping** if available. Check highlights and shadow detail in the same shot. |
| Entering a tunnel blinds the player | Bound **auto exposure** and tune adaptation time. Limit **bloom** so nearby bright objects stay distinct. |
| The scene lacks speed or focus | Try restrained **per-object motion blur** or **depth of field** for a replay. Check aiming and HUD clarity during play. |
| Shots feel inconsistent | Establish a palette and apply a subtle **color grade** or **LUT**. Leave **grain**, **vignette** and **chromatic aberration** off until each has a purpose. |
| Thin edges flicker or rendering costs too much | Evaluate **TAA** for temporal stability and supported **DLSS** or **FSR** upscaling modes for performance. Inspect ghost trails behind fast objects. |

## Characters and animation

| What you see | What to ask for |
| --- | --- |
| Walks snap into runs | Start with **blend trees** and matched footfall timing. Consider **motion matching** when you have a suitable library of movement clips. |
| Feet slide or sink into steps | Match movement speed to the clip, then use **foot IK** and pelvis adjustment for uneven ground. |
| Lunges feel weightless | Test **root motion** for the committed part of an attack. Check how collisions interrupt it. Clean up **motion capture** contacts before blending. |
| Dialogue or secondary movement feels stiff | Layer **facial blend shapes** over **lip sync**. Add **cloth**, **hair simulation** or **active ragdoll** selectively. Check for clipping during fast turns. |

## Game feel

| What you see | What to ask for |
| --- | --- |
| Players press jump and nothing happens | Add **input buffering** just before landing and **coyote time** just after leaving a ledge. Log the input and accepted jump times. |
| Hits lack impact | Align the contact frame, sound and reaction. Test brief **hit stop**, directional **screen shake** or **controller rumble** one at a time. |
| The camera fights the player | Tune **spring-arm** damping, collision recovery and look-ahead. Limit the **FOV kick** on boost and offer a reduced-motion mode. |
| Explosions obscure the next decision | Use short **GPU particle** bursts, **flipbooks** and tapering **trails**. Clear the center of the screen quickly. |
| Breaking objects feels cosmetic | Use **rigid bodies** or authored **destruction** where debris changes a route or communicates force. Cap active fragments. |

## Enemy AI and gameplay systems

| What you see | What to ask for |
| --- | --- |
| Enemies switch actions unpredictably | Start with a **finite state machine** and visible transition reasons. Use a **behavior tree** for branching sequences, **utility AI** to score competing actions or **GOAP** to plan a chain of actions toward a goal. |
| Agents jam in doorways | Use **NavMesh pathfinding** for routes, local avoidance for nearby agents and queues for narrow doors. Use **boids** for flocking in open space. |
| Players repeat an action without making a choice | Change the **core loop** so a safer route costs time or a stronger attack creates risk. Test the choice before adding **progression** or tuning the **difficulty curve**. |
| Reloading breaks a mission | Give **quests** and **inventory** items stable IDs. Version the **save system** and test loading immediately before and after each reward. |

## Audio

| What you hear | What to ask for |
| --- | --- |
| A threat is hard to locate | Try **spatial audio** with **HRTF** for headphones, **occlusion** behind walls and **reverb zones** for transitions between spaces. Test speakers separately. |
| Repeated actions sound mechanical | Vary **Foley** by surface and speed. Rotate samples without immediate repeats. Use **ducking** to make room for important cues. |
| The score changes abruptly | Crossfade **adaptive music layers** at musical boundaries. Add a delay before leaving combat so the mix stays stable near the detection threshold. |

## Performance and scale

| What you measure | What to ask for |
| --- | --- |
| Distant geometry dominates the frame | Add **levels of detail (LOD)** based on screen size or use supported **virtualized geometry** such as Nanite. Inspect transitions in motion. |
| Many hidden objects still render | Check **frustum culling** first. Test **occlusion culling** where walls or hills hide large groups of objects. |
| Fast travel causes stalls or distant coordinates jitter | Prefetch **world streaming** chunks along the travel direction. Consider a **floating origin** for precision issues. Test physics and effects across shifts. |
| Spawning causes spikes or draw submission is expensive | Try **object pooling** for frequent allocations and **batching** or **instancing** for repeated draws. Measure each change separately. |
| A large parallel simulation consumes CPU time | Evaluate **compute shaders** if the renderer supports them. Include data transfer and synchronization in the comparison. |

**Engine check.** Treat named technologies as options. Before asking for one, have the assistant identify the installed engine version, rendering backend, required assets and available integrations. For a browser game, a cheap fallback might be a sky gradient, distance fog and one shadowed sun. Keep it available while testing more expensive effects.
