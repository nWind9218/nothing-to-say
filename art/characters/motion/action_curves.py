"""Run in Blender. Edit the custom properties in the Graph Editor, then run again to bake.
The rig stores short, independent timing channels on the same 60 fps timeline.
"""
from pathlib import Path
import bpy

ROOT = Path(__file__).resolve().parents[3]
NAME = "NTS • Chèo và giật máy"
RIG = "Nhịp • Motion controls"

# Seconds from the start of the clip. The holds keep contact through the power phase.
CHANNELS = {
    'sweep': [(0, 0), (.045, 0), (.112, .115), (.255, .757), (.353, 1), (.4, 1)],
    'immerse': [(0, 0), (.043, .255), (.112, 1), (.303, 1), (.344, .73), (.4, 0)],
    'reach': [(0, 0), (.064, .177), (.154, .85), (.213, 1), (.383, 1), (.468, .69), (.60, 0)],
    'palm': [(0, 0), (.14, 0), (.215, .084), (.355, .763), (.47, 1), (.60, 1)],
    'snap': [(0, 0), (.073, 0), (.125, .8), (.162, 1), (.243, .65), (.46, 0), (.5, 0)],
    'yank': [(0, 0), (.027, .15), (.070, .855), (.104, 1), (.30, 1)],
    'returnGrip': [(0, 1), (.119, 1), (.163, .87), (.229, .28), (.278, .024), (.30, 0)],
}

def setup():
    scene = bpy.data.scenes.get(NAME) or bpy.data.scenes.new(NAME)
    bpy.context.window.scene = scene
    scene.render.fps = 60
    rig = scene.objects.get(RIG)
    if not rig:
        rig = bpy.data.objects.new(RIG, None)
        scene.collection.objects.link(rig)
        rig.empty_display_size = .12
        rig.location = (0, 0, -.25)
        for name, knots in CHANNELS.items():
            for t, v in knots:
                rig[name] = float(v)
                rig.keyframe_insert(data_path=f'["{name}"]', frame=1+60*t, group=name)
        for curve in rig.animation_data.action.fcurves:
            for p in curve.keyframe_points:
                p.interpolation = 'BEZIER'
                p.handle_left_type = p.handle_right_type = 'AUTO_CLAMPED'
            curve.update()
    return rig

def bake(rig):
    lines = ['// Generated from Blender by art/characters/motion/action_curves.py at 120 Hz.']
    for name, knots in CHANNELS.items():
        curve = rig.animation_data.action.fcurves.find(f'["{name}"]')
        samples = [round(curve.evaluate(1 + i/2), 5) for i in range(1+round(120*knots[-1][0]))]
        assert min(samples) >= 0 and max(samples) <= 1
        lines.append(f'export const {name} = sample({samples});')
    lines.extend(['', 'function sample(points) {',
                  '  return seconds => {',
                  '    const t = Math.max(0, Math.min(points.length - 1, seconds * 120));',
                  '    const i = Math.floor(t);',
                  '    return points[i] + (t - i) * ((points[i+1] ?? points[i]) - points[i]);',
                  '  };', '}', ''])
    (ROOT / 'src/characters/motion-curves.mjs').write_text('\n'.join(lines), encoding='utf-8')
    print('Baked', len(CHANNELS), 'channels')

bake(setup())
