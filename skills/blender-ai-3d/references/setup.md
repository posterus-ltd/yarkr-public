# Connecting an agent to Blender

## Live: MCP bridge

An add-on inside a running Blender listens on a local port. The agent's MCP server forwards tool calls (run Python,
list objects, screenshot the viewport) to it.

**Official (Blender Lab, Blender 5.1+)**

1. Update Blender to 5.1 or newer.
2. Install the MCP add-on from blender.org/lab/mcp-server. If you drag and drop it, drop it twice: the first drop
   adds the Blender Lab repository, the second installs the add-on (and you get update notifications).
3. Edit › Preferences › System › enable **Allow Online Access**.
4. Edit › Preferences › Add-ons › MCP › **Start MCP Bridge Server**. Status should read "Server is running".
5. Register the server with your agent: some desktop clients take the `.mcpb` bundle from the page (drop it on the
   extensions settings, then restart the client fully); others take the server command or URL in their MCP config.
   Read the page's security warning first.

**Community (`mcp-for-blender`, older Blender, any MCP client)**

```bash
uvx mcp-for-blender install-addon        # installs the Blender add-on
# then register the server in your agent's MCP config, e.g.  command: uvx  args: [mcp-for-blender]
```

Enable "Interface: MCP for Blender" in Add-ons and press N in the viewport to see its panel. It also has hooks for
asset libraries (Poly Haven, Sketchfab) and image-to-3D generators.

**Port trap:** both add-ons default to port 9876. Run one and disable the other.

**Smoke test (read-only):**
```
List every object in my open Blender scene with its type and dimensions.
Take a screenshot of the viewport. Change nothing.
```
If the agent names the default cube, you're in.

## Headless: scripts

| OS | Binary |
| --- | --- |
| macOS | `/Applications/Blender.app/Contents/MacOS/Blender` |
| Linux | `blender` on PATH, or the extracted tarball's `blender` |
| Windows | `"C:\Program Files\Blender Foundation\Blender 4.x\blender.exe"` |

Write the exact path into the rules file once so the agent never asks again.

```bash
# build: start empty, run the build, save the .blend
blender -b --factory-startup --python build/00_all.py -- --preview
# one still from the saved file
blender -b out/scene.blend -o //renders/f_#### -F PNG -f 120
# frames 1..600
blender -b out/scene.blend -o //frames/f_#### -F PNG -s 1 -e 600 -a
```

- Everything after `--` reaches the script in `sys.argv`; parse it with `sys.argv[sys.argv.index("--")+1:]`.
- `--factory-startup` ignores the user's prefs and startup file, so builds are reproducible. GPU settings must then
  be set by the script (`bl_util.use_gpu()`).
- Python errors in `-b` mode don't always set a non-zero exit code. Wrap the build in `try/except` and call
  `sys.exit(1)`. `bl_util.run_main()` does this.
- Print the version at the start of every build: `bpy.app.version_string`. Socket and enum names differ across
  4.x/5.x; never guess, introspect (`[s.name for s in node.inputs]`, `prop.enum_items`).

## Build layout

```
project/
  AGENTS.md            # the rules file (or CLAUDE.md, .cursorrules …)
  ref/                 # orthographic views, mood frame, dimensions.md
  parts.json | shot.json
  build/
    bl_util.py
    00_all.py          # imports and runs every step in order, saves out/scene.blend
    10_terrain.py  20_materials.py  30_lighting.py  40_props.py
    50_character.py  60_sims.py  70_camera.py  80_render.py
  assets/              # user-supplied meshes, mocap (FBX/BVH), HDRIs
  out/ renders/ frames/
```

Each step is a function `build(ctx)` that's safe to rerun: it deletes what it created before (by name or by collection)
and creates it again. `00_all.py` runs the steps in order. To fix one area, edit one file and rerun everything. That's
cheap compared to debugging a .blend whose state nobody knows.

## Tokens

A screenshot per step adds up quickly. In live mode, ask for object lists and numbers by default and screenshots only
at checkpoints. In headless mode, render small (960×540, 16–64 samples) and look only at the PNGs the loop needs.
