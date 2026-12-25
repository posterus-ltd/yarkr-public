"""Helpers for headless and live Blender builds driven by an AI agent.

Copy into the project's build/ folder and import at the top of every step:

    import sys, os; sys.path.insert(0, os.path.dirname(__file__))
    from bl_util import *

Targets Blender 4.2+ and 5.x. Node socket and enum names changed between versions, so set them through
set_in / link / pick_enum, which try known aliases and print what exists when nothing matches.
"""
import math
import sys
import traceback

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

# Old name <-> new name pairs for Principled BSDF and friends (4.0 renamed many sockets).
ALIASES = {
    "Specular IOR Level": ["Specular"],
    "Subsurface Weight": ["Subsurface"],
    "Emission Color": ["Emission"],
    "Coat Weight": ["Clearcoat"],
    "Coat Roughness": ["Clearcoat Roughness"],
    "Sheen Weight": ["Sheen"],
    "Transmission Weight": ["Transmission"],
}
for _new, _olds in list(ALIASES.items()):
    for _old in _olds:
        ALIASES.setdefault(_old, []).append(_new)


# ---------------------------------------------------------------- run / args

def args():
    """Flags after `--` on the command line, e.g. `-- --preview --frames 1,150`. Returns a dict."""
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out, i = {}, 0
    while i < len(argv):
        k = argv[i].lstrip("-")
        if i + 1 < len(argv) and not argv[i + 1].startswith("--"):
            out[k] = argv[i + 1]
            i += 2
        else:
            out[k] = True
            i += 1
    return out


def run_main(fn):
    """Run fn(args()) and exit non-zero on any exception (blender -b otherwise exits 0)."""
    print("Blender", bpy.app.version_string)
    try:
        fn(args())
    except Exception:
        traceback.print_exc()
        sys.exit(1)


def clean_scene():
    """Empty the current scene and orphan data, so a build always starts from the same state."""
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras,
                 bpy.data.node_groups, bpy.data.particles, bpy.data.textures, bpy.data.images):
        for block in list(coll):
            if block.users == 0:
                coll.remove(block)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)


def collection(name, parent=None):
    """Get or create a collection linked under parent (default: scene root)."""
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    parent = parent or bpy.context.scene.collection
    if c.name not in parent.children:
        parent.children.link(c)
    return c


# ---------------------------------------------------------------- nodes

def _sock(sockets, key, node_name=""):
    if isinstance(key, int):
        return sockets[key]
    for name in [key] + ALIASES.get(key, []):
        if name in sockets:
            return sockets[name]
    # identifiers sometimes differ from names; try them too
    for s in sockets:
        if s.identifier == key:
            return s
    raise KeyError(f"{node_name}: no socket {key!r}; have {[s.name for s in sockets]}")


def set_in(node, key, value):
    """Set an input socket's default value by name (aliases tried) or index."""
    _sock(node.inputs, key, node.name).default_value = value


def node(nt, bl_idname, **props):
    """Add a node and set its properties, e.g. node(nt, 'ShaderNodeMath', operation='MULTIPLY')."""
    n = nt.nodes.new(bl_idname)
    for k, v in props.items():
        if hasattr(n, k):
            setattr(n, k, v)
        else:
            print(f"warning: {bl_idname} has no property {k}")
    return n


def link(nt, a, out_key, b, in_key):
    """Link a.outputs[out_key] -> b.inputs[in_key] by name (aliases tried) or index."""
    return nt.links.new(_sock(a.outputs, out_key, a.name), _sock(b.inputs, in_key, b.name))


def new_mat(name):
    """New node material with a Principled BSDF; returns (material, node_tree). Replaces a same-named one."""
    old = bpy.data.materials.get(name)
    if old:
        bpy.data.materials.remove(old)
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True  # always on (and deprecated) in newer versions
    except Exception:
        pass
    nt = m.node_tree
    if "Principled BSDF" not in nt.nodes:
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        link(nt, bsdf, "BSDF", nt.nodes["Material Output"], "Surface")
    return m, nt


def pick_enum(obj, prop, preferred):
    """Set obj.prop to the first value in preferred that the enum accepts; returns it or None."""
    try:
        items = [i.identifier for i in obj.bl_rna.properties[prop].enum_items]
    except KeyError:
        items = []
    for p in preferred:
        if p in items or not items:
            try:
                setattr(obj, prop, p)
                return p
            except (TypeError, ValueError):
                continue
    print(f"warning: none of {preferred} valid for {prop}; have {items}")
    return None


def assign(ob, mat):
    ob.data.materials.clear()
    ob.data.materials.append(mat)


# ---------------------------------------------------------------- render

def use_gpu():
    """Enable every GPU Cycles can see (OptiX/CUDA/HIP/Metal/oneAPI); fall back to CPU. Returns the backend."""
    scene = bpy.context.scene
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
    except KeyError:
        scene.cycles.device = "CPU"
        return "CPU"
    for backend in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
        try:
            prefs.compute_device_type = backend
        except (TypeError, ValueError):
            continue
        if hasattr(prefs, "refresh_devices"):
            prefs.refresh_devices()
        else:
            prefs.get_devices()
        gpus = [d for d in prefs.devices if d.type == backend]
        if gpus:
            for d in prefs.devices:
                d.use = d.type == backend
            scene.cycles.device = "GPU"
            print("Cycles device:", backend, [d.name for d in gpus])
            return backend
    scene.cycles.device = "CPU"
    print("Cycles device: CPU")
    return "CPU"


def quality(mode="preview", scene=None):
    """Switch between preview and final settings without touching anything else."""
    s = scene or bpy.context.scene
    c = s.cycles
    if mode == "preview":
        s.render.resolution_percentage = 38
        c.samples, c.adaptive_threshold = 48, 0.05
        c.volume_step_rate = 2.0
    else:
        s.render.resolution_percentage = 100
        c.samples, c.adaptive_threshold = 512, 0.01
        c.volume_step_rate = 1.0
    c.use_adaptive_sampling = True
    c.use_denoising = True
    s.render.use_stamp = False


def compositor_tree(scene=None):
    """The scene's compositor node tree in 4.x (scene.node_tree) or 5.x (compositing node group)."""
    s = scene or bpy.context.scene
    if hasattr(s, "compositing_node_group"):
        if s.compositing_node_group is None:
            s.compositing_node_group = bpy.data.node_groups.new("Compositor", "CompositorNodeTree")
        return s.compositing_node_group
    s.use_nodes = True
    return s.node_tree


# ---------------------------------------------------------------- geometry queries

def ground_hit(terrain, x, y, z_from=2000.0):
    """Raycast straight down onto terrain at world (x, y). Returns (location, normal) in world space or None."""
    dg = bpy.context.evaluated_depsgraph_get()
    mw = terrain.matrix_world
    inv = mw.inverted()
    o = inv @ Vector((x, y, z_from))
    d = (inv.to_3x3() @ Vector((0, 0, -1))).normalized()
    ok, loc, nor, _ = terrain.evaluated_get(dg).ray_cast(o, d, depsgraph=dg)
    if not ok:
        return None
    return mw @ loc, (mw.to_3x3().inverted().transposed() @ nor).normalized()


def _world_bvh(ob, dg):
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    mw = ob.matrix_world
    verts = [mw @ v.co for v in me.vertices]
    polys = [tuple(p.vertices) for p in me.polygons]
    ev.to_mesh_clear()
    return BVHTree.FromPolygons(verts, polys), verts


def part_gaps(pairs):
    """pairs: {child_name: parent_name}. Returns {child: (gap_m, overlapping_faces)}; gap 0 = touching."""
    dg = bpy.context.evaluated_depsgraph_get()
    out = {}
    for child, parent in pairs.items():
        ct, cverts = _world_bvh(bpy.data.objects[child], dg)
        pt, _ = _world_bvh(bpy.data.objects[parent], dg)
        overlap = len(ct.overlap(pt))
        gap = 0.0 if overlap else min(pt.find_nearest(v)[3] for v in cverts)
        out[child] = (round(gap, 5), overlap)
        print(f"gap {child} -> {parent}: {gap * 1000:.1f} mm, overlapping faces {overlap}")
    return out


def tri_count(objects=None):
    dg = bpy.context.evaluated_depsgraph_get()
    total = 0
    for ob in objects or [o for o in bpy.context.scene.objects if o.type == "MESH"]:
        ev = ob.evaluated_get(dg)
        me = ev.to_mesh()
        total += sum(len(p.vertices) - 2 for p in me.polygons)
        ev.to_mesh_clear()
    return total


def foot_slide(armature, bones, terrain=None, frames=None, speed_max=0.05, height_max=0.08):
    """Max horizontal drift (m) of each foot bone while planted. Planted = slow and near the ground."""
    s = bpy.context.scene
    frames = frames or range(s.frame_start, s.frame_end + 1)
    tracks = {b: [] for b in bones}
    for f in frames:
        s.frame_set(f)
        for b in bones:
            p = armature.matrix_world @ armature.pose.bones[b].head
            ground = 0.0
            if terrain is not None:
                hit = ground_hit(terrain, p.x, p.y)
                ground = hit[0].z if hit else 0.0
            tracks[b].append(Vector((p.x, p.y, p.z - ground)))
    result = {}
    for b, pts in tracks.items():
        worst, start = 0.0, None
        for i in range(1, len(pts)):
            planted = (pts[i] - pts[i - 1]).length < speed_max and pts[i].z < height_max
            if planted:
                if start is None:
                    start = pts[i]
                worst = max(worst, (pts[i].xy - start.xy).length)
            else:
                start = None
        result[b] = round(worst, 4)
        print(f"foot slide {b}: {worst * 100:.1f} cm")
    return result


# ---------------------------------------------------------------- simulation

def bake_cloth(ob, frame_start=None, frame_end=None):
    """Bake one object's cloth cache headlessly. Bake before rendering; out-of-order frames break sims."""
    mod = next(m for m in ob.modifiers if m.type == "CLOTH")
    pc = mod.point_cache
    s = bpy.context.scene
    pc.frame_start = frame_start if frame_start is not None else s.frame_start
    pc.frame_end = frame_end if frame_end is not None else s.frame_end
    with bpy.context.temp_override(scene=s, object=ob, active_object=ob, point_cache=pc):
        bpy.ops.ptcache.free_bake()
        bpy.ops.ptcache.bake(bake=True)


def bake_all():
    """Bake every point cache in the scene (cloth, particles, dynamic paint)."""
    with bpy.context.temp_override(scene=bpy.context.scene):
        bpy.ops.ptcache.free_bake_all()
        bpy.ops.ptcache.bake_all(bake=True)


def frame_driver(socket_owner, path, expr, index=-1):
    """Drive a property from the frame, e.g. animate noise along the wind:
    frame_driver(mapping.inputs['Location'], 'default_value', 'frame*0.02', index=0)."""
    fc = socket_owner.driver_add(path, index) if index >= 0 else socket_owner.driver_add(path)
    fc.driver.expression = expr
    return fc


def look_at(ob, target):
    d = Vector(target) - ob.location
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def deg(x):
    return math.radians(x)
