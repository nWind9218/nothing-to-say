"""Render the 60 Hz action edit on every third frame (20 fps)."""
from pathlib import Path
import sys

import bpy

scene = bpy.context.scene
folder = Path(sys.argv[sys.argv.index('--')+1]).resolve()
folder.mkdir(parents=True, exist_ok=True)
scene.render.filepath = str(folder / 'frame-####')
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.use_overwrite = False
scene.frame_step = 3
bpy.ops.render.render(animation=True)
