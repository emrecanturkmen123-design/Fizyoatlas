#!/bin/bash
# Makes the showcase muscles of the whole body (app/vitrin.ts) again, headless:
#   scripts/vitrin/build.sh /path/to/Z-Anatomy/Startup.blend /path/to/empty/work/folder
# Needs Blender 5 and about five minutes. Source: Z-Anatomy, derived from BodyParts3D, CC BY-SA 4.0.
# muscles.json: atlas parts -> source object; without a usable source (null) the atlas shape stays and gets no fibres.
# bones.json: source bone -> atlas bone, for the registration. The source swaps the names of the upper and lower trapezius; the list corrects that.
# settings.json: lengths in metres (shape, rim: smoothing; grain, fill: reach of the fibre direction) and triangle budgets.
# above: outer muscles that settle.py lays over deeper ones; over bone: sheets it also lays over bone.
# Face and foot muscles marked `placed` come from scripts/import-face-muscles.py and stay where that import put them; edge on bone: their free edge lies on the skull.
# skin: muscles that end in the skin, where the source's tendon mark stays faint.
# The outer aponeurosis of the abdominal wall is not marked in the source; process.py adds it from the edge of the rectus.
set -e
export Z_ANATOMY_BLEND=$1 VITRIN_WORK=$2 OMP_NUM_THREADS=2 PYTHONDONTWRITEBYTECODE=1
here=$(cd "$(dirname "$0")" && pwd); blender=${BLENDER:-blender}; mkdir -p "$2/out" "$2/fit" "$2/ao" "$2/exp"
step() { "$blender" -b --factory-startup --disable-autoexec --python-exit-code 1 --python "$here/$1.py" -- "$2"; }
step extract all; step register all
for i in 0 1 2 3; do step process $i/4 & p[$i]=$!; done; for q in "${p[@]}"; do wait $q; done
step settle all
for i in 0 1 2 3; do step ao $i/4 & p[$i]=$!; done; for q in "${p[@]}"; do wait $q; done
step export all; node "$here/../pack-vitrin.mjs" "$2/exp"
