"""Bake a smoothed over-the-shoulder camera that follows a moving subject.

Each frame: desired position = subject + heading-rotated offset; desired target = head + look-ahead along the
heading. Both follow through a critically damped spring (inertia, no overshoot), the camera is pulled in if the
terrain blocks the line from the head, and low-frequency handheld noise is added. Result: one keyframe per frame.

Use from a build step:
    from camera_rig import bake_ots_camera
    bake_ots_camera(cam, subject=bpy.data.objects["Traveler"], head=("Rig", "mixamorig:Head"),
                    terrain=bpy.data.objects["Terrain"], offset=(0.55, -2.6, 1.65))

Offset is (right, forward, up) in the subject's heading frame; negative forward = behind.
"""
import math
import random

import bpy
from mathutils import Euler, Vector


def _pos(spec):
    """World position of an object, or of a pose bone given as (armature_name, bone_name)."""
    if isinstance(spec, tuple):
        arm = bpy.data.objects[spec[0]]
        return arm.matrix_world @ arm.pose.bones[spec[1]].head
    return spec.matrix_world.translation.copy()


def _noise_fn(seed, octaves=3, base_hz=0.35):
    rnd = random.Random(seed)
    waves = [(base_hz * (1.9 ** i) * rnd.uniform(0.8, 1.2), rnd.uniform(0, 6.283), 1 / (1.8 ** i)) for i in range(octaves)]
    norm = sum(a for _, _, a in waves)
    return lambda t: sum(a * math.sin(6.283 * hz * t + ph) for hz, ph, a in waves) / norm


def bake_ots_camera(cam, subject, head=None, terrain=None, offset=(0.55, -2.6, 1.65), look_ahead=6.0,
                    spring_hz=1.2, target_spring_hz=1.8, noise_deg=0.25, min_clearance=0.4,
                    frame_start=None, frame_end=None, heading_window=8, seed=7):
    s = bpy.context.scene
    fps = s.render.fps / s.render.fps_base
    dt = 1.0 / fps
    f0 = frame_start or s.frame_start
    f1 = frame_end or s.frame_end
    head = head or subject

    # sample the subject once (frame_set is the slow part)
    roots, heads = [], []
    for f in range(f0, f1 + 1):
        s.frame_set(f)
        roots.append(_pos(subject))
        heads.append(_pos(head))

    def heading(i):
        a = roots[max(0, i - heading_window)]
        b = roots[min(len(roots) - 1, i + heading_window)]
        d = Vector((b.x - a.x, b.y - a.y, 0))
        if d.length < 1e-4:  # standing still: use the subject's facing (-Y forward)
            m = subject.matrix_world.to_3x3()
            d = m @ Vector((0, -1, 0))
            d.z = 0
        return d.normalized()

    def desired(i):
        fwd = heading(i)
        right = Vector((fwd.y, -fwd.x, 0))
        pos = roots[i] + right * offset[0] + fwd * offset[1] + Vector((0, 0, offset[2]))
        tgt = heads[i] + fwd * look_ahead
        return pos, tgt

    nx, ny, nz = _noise_fn(seed), _noise_fn(seed + 1), _noise_fn(seed + 2, base_hz=0.2)
    w, wt = 2 * math.pi * spring_hz, 2 * math.pi * target_spring_hz
    pos, tgt = desired(0)
    vel, tvel = Vector(), Vector()
    prev_rot = None
    cam.animation_data_clear()

    for i, f in enumerate(range(f0, f1 + 1)):
        want_pos, want_tgt = desired(i)
        # critically damped springs (semi-implicit Euler, stable for w*dt << 1)
        vel += (-2 * w * vel - w * w * (pos - want_pos)) * dt
        pos = pos + vel * dt
        tvel += (-2 * wt * tvel - wt * wt * (tgt - want_tgt)) * dt
        tgt = tgt + tvel * dt

        cam_pos = pos.copy()
        if terrain is not None:
            cam_pos = _avoid_terrain(terrain, heads[i], cam_pos, min_clearance)

        rot = (tgt - cam_pos).to_track_quat("-Z", "Y").to_euler("XYZ", prev_rot) if prev_rot else \
            (tgt - cam_pos).to_track_quat("-Z", "Y").to_euler("XYZ")
        t = i * dt
        amp = math.radians(noise_deg)
        rot = Euler((rot.x + amp * nx(t), rot.y + 0.3 * amp * nz(t), rot.z + amp * ny(t)), "XYZ")
        prev_rot = rot

        cam.location = cam_pos
        cam.rotation_euler = rot
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)

    _report(cam, f0, f1, fps)


def _avoid_terrain(terrain, head, cam_pos, clearance):
    dg = bpy.context.evaluated_depsgraph_get()
    inv = terrain.matrix_world.inverted()
    o, e = inv @ head, inv @ cam_pos
    d = e - o
    dist = d.length
    ok, loc, _, _ = terrain.evaluated_get(dg).ray_cast(o, d.normalized(), distance=dist, depsgraph=dg)
    if ok:
        cam_pos = head + (cam_pos - head) * (0.9 * (loc - o).length / dist)
    # keep clearance above the ground directly below
    ok, loc, _, _ = terrain.evaluated_get(dg).ray_cast(inv @ (cam_pos + Vector((0, 0, 500))), Vector((0, 0, -1)), depsgraph=dg)
    if ok:
        ground = (terrain.matrix_world @ loc).z
        cam_pos.z = max(cam_pos.z, ground + clearance)
    return cam_pos


def _report(cam, f0, f1, fps):
    """Print the worst angular acceleration (deg/s^2): spikes mean jerk."""
    s = bpy.context.scene
    rots = []
    for f in range(f0, f1 + 1):
        s.frame_set(f)
        rots.append(cam.matrix_world.to_quaternion())
    worst, at = 0.0, f0
    for i in range(2, len(rots)):
        a1 = math.degrees(rots[i - 1].rotation_difference(rots[i - 2]).angle) * fps
        a2 = math.degrees(rots[i].rotation_difference(rots[i - 1]).angle) * fps
        acc = abs(a2 - a1) * fps
        if acc > worst:
            worst, at = acc, f0 + i
    print(f"camera: max angular acceleration {worst:.0f} deg/s^2 at frame {at}")
