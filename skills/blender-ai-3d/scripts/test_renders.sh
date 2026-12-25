#!/usr/bin/env bash
# Render preview stills of a saved .blend at the given frames, plus a contact sheet.
#
#   BLENDER=/Applications/Blender.app/Contents/MacOS/Blender \
#   scripts/test_renders.sh out/scene.blend 1,150,300,450,600 [outdir=renders/test] [percent=38] [samples=48]
#
# Stills are written as <outdir>/f_####.png and the sheet as <outdir>/sheet.png (needs ffmpeg).
# Open both with your image viewer or the agent's image-reading tool, then run measure.py on them.
set -euo pipefail

BLEND=${1:?usage: test_renders.sh scene.blend FRAMES [outdir] [percent] [samples]}
FRAMES=${2:?frames, comma separated, e.g. 1,150,300}
OUT=${3:-renders/test}
PCT=${4:-38}
SPP=${5:-48}
BLENDER=${BLENDER:-blender}

mkdir -p "$OUT"
OUT_ABS=$(cd "$OUT" && pwd)

# --python-expr runs before -o/-f because Blender processes arguments in order.
"$BLENDER" -b "$BLEND" --python-expr "
import bpy
s = bpy.context.scene
s.render.resolution_percentage = $PCT
s.render.use_stamp = False
if s.render.engine == 'CYCLES':
    s.cycles.samples = $SPP
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.05
    s.cycles.use_denoising = True
s.render.image_settings.file_format = 'PNG'
" -o "$OUT_ABS/f_####" -F PNG -f "$FRAMES"

N=$(ls "$OUT_ABS"/f_*.png | wc -l | tr -d ' ')
if command -v ffmpeg >/dev/null && [ "$N" -gt 1 ]; then
  COLS=$(( N < 3 ? N : 3 ))
  ROWS=$(( (N + COLS - 1) / COLS ))
  ffmpeg -loglevel error -y -pattern_type glob -i "$OUT_ABS/f_*.png" \
    -vf "scale=640:-1,tile=${COLS}x${ROWS}:padding=4" -frames:v 1 "$OUT_ABS/sheet.png"
  echo "sheet: $OUT_ABS/sheet.png"
fi
ls "$OUT_ABS"/f_*.png
