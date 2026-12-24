"""Run from Blender with the reviewed Trio.blend open to rebuild the front edit."""
import sys
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import animate
import stage

scene = bpy.context.scene
assert Path(bpy.data.filepath).name == 'Trio.blend'
animate.setup(scene)
animate.library()
tiller = animate.ensemble(scene)
stage.set_stage(scene,tiller)
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).resolve().parents[1]/'Trio-Motion.blend'), compress=True)
