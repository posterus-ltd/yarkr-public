# Characters: generator in, Blender out

Don't model organic shapes in code. Get a mesh (the user's asset, an image-to-3D generator run locally, or a hosted
generator, often under $1 a model), then do everything after the mesh in Blender with scripts.

## 1. Turnaround sheet

Ask an image model for one sheet or separate files:

```
Character turnaround: front, side, back. Orthographic, no perspective. A-pose, arms 45° from the body,
hands open and empty, feet flat. Plain white background, flat even light, no shadows. Same scale in every view.
```

- **Empty hands.** Anything held melts into the mesh; add props later as separate objects.
- **Every view in its own slot.** A side view fed into the back slot gives the character a second face.
- Give the generator its multi-view input if it has one; otherwise use the front view.

## 2. Clean before any bone

Script these in order and print the numbers after each:

1. Import (`bpy.ops.wm.obj_import`, `bpy.ops.import_scene.gltf`, `bpy.ops.import_scene.fbx`).
2. Apply transforms; face -Y; feet on Z = 0 (`obj.location.z -= min(v.co.z for world verts)`); real height in metres.
3. Merge by distance (0.0001–0.001 m), recalculate normals outside, delete loose geometry.
4. Decimate **a copy** to the triangle budget; bake the original's colour (and normal) onto the copy.
5. Check: non-manifold edge count, tris, height, the lowest Z of the feet.

## 3. Split the blob

Generators give you one fused shell. Separate head, torso, arms, hands, legs, clothing and cape by selecting along
seams (edge loops where colour or normal changes sharply), so clothing can be weighted and simulated on its own.
A cape that will be cloth-simulated must be a separate mesh with a clean border and a few rows of quads near the shoulders.

## 4. Joints → bones

Render a front and a side view with a 10 cm grid overlay, read joint positions into `joints.json`
(`{"hips": [x, y, z], "spine": …}`), then create the armature from it. Use Mixamo-style names (`mixamorig:Hips`,
`mixamorig:LeftUpLeg` …) or the names of the mocap you'll use, so retargeting and engines map bones automatically.
Alternatively, upload the cleaned mesh to an auto-rigger and import the rigged FBX.

## 5. Weights by rules

Start from automatic weights (`bpy.ops.object.parent_set(type='ARMATURE_AUTO')`), then enforce:

- torso, coat and backpack straps: 0 on upper-arm, forearm and hand bones
- hands: 100 % on their hand/finger bones
- head: 100 % on head/neck
- cape: not skinned beyond a pin strip at the shoulders. Cloth does the rest.

Test poses: arms up 90°, a deep squat, and the head turned 60°. Measure stretch on the clothing edges (edge length change
> 15 % fails).

## 6. Motion

- **Mocap first.** Ask the user for FBX/BVH clips (walk against wind, stumble, turn, look around). Free libraries
  exist (e.g. CMU's BVH set, Mixamo with an account). The agent can't sign in to download them; the user supplies the files.
- Import BVH with `bpy.ops.import_anim.bvh(filepath=…, global_scale=…, use_fps_scale=True)`. Retarget with a
  retarget add-on, or with copy-rotation constraints per mapped bone, then bake (`bpy.ops.nla.bake`, visual keying).
- **Ground it with IK.** On uneven dunes, add IK chains on both legs targeting empties. For each step, raycast the
  terrain under the planted foot (`bl_util.ground_hit`) and key the target there for the frames the foot is planted.
  Plant detection: foot speed < 0.05 m/frame and height < 0.08 m. Hips follow the average foot height with a 2–3
  frame lag.
- **Weight transfer:** lean the spine 5–12° into the wind; widen the stance by ~10 %; shorten the stride on the
  uphill side; add a recovery stumble on a gust peak (same frame the cape and the particles spike).
- **Check in numbers:** `bl_util.foot_slide()` gives the max foot drift while planted, which must be < 1 cm. Loop seams:
  pose difference between the first and last frame < 1°.
- If there's no mocap, a procedural walk (IK feet placed on raycast footfalls, hip bob, arm counter-swing) is a
  stand-in. Say so; it will not read as "realistic motion capture".

## 7. Export

Apply scale, export FBX (`bpy.ops.export_scene.fbx`, `add_leaf_bones=False`, `bake_anim=True`) or glTF for web.
Re-import into a clean scene and check the dimensions and the first-frame pose.
