"""Export the skiff, its motor and the river rock to one GLB for Babylon.js.

blender --background --factory-startup --python art/characters/export/export_boat.py \
    -- <output folder>

Shapes come from ../motion/skiff.py. One node per moving part, named after the
track in play/scene.mjs, with vertices in boat space (1 unit = 1/2.2 m, Z up).
"""
import sys
import time
from pathlib import Path

import bpy
import numpy as np

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / 'motion')]
import skiff
from export_glb import Glb, weld

# Rounded edges carry most of the triangles: segments per bevel, 0 for none.
LODS = {'': 1, '.lod1': 0}


def main():
    out = Path(sys.argv[sys.argv.index('--')+1])
    out.mkdir(parents=True, exist_ok=True)
    start = time.time()
    objects = list(skiff.build().objects)
    for suffix, segments in LODS.items():
        g = Glb()
        paint = g.add('materials', dict(name='Màu đỉnh', pbrMetallicRoughness=dict(
            baseColorFactor=[1, 1, 1, 1], metallicFactor=0, roughnessFactor=.7)))
        root = g.add('nodes', dict(name='boat', children=[], rotation=[-.5**.5, 0, 0, .5**.5]))
        g.doc['scenes'].append(dict(nodes=[root]))
        parts, total = {}, 0
        for o in objects:
            for m in o.modifiers:
                m.show_viewport = segments > 0
                m.segments = max(1, segments)
            parts.setdefault(o['part'], []).append(shape(o)[:3])
        for name, chunks in parts.items():
            *v, idx = weld(*(np.concatenate(x) for x in zip(*chunks)))
            total += len(idx)//3
            g.doc['nodes'][root]['children'].append(
                g.add('nodes', dict(name=name, mesh=g.mesh(name, *v, idx, paint))))
        for empty in ('skins', 'animations'):
            del g.doc[empty]
        path = out/('boat'+suffix+'.glb')
        g.save(path)
        print('GLB', path.name, 'tris', total, sorted(parts), 'MB',
              round(path.stat().st_size/1e6, 2), flush=True)
    print('seconds', round(time.time()-start, 1))


def shape(o):
    """Like export_glb.reduced, but keeps the bevel instead of decimating."""
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = me.to_mesh()
    mesh.calc_loop_triangles()
    n = len(mesh.loop_triangles)
    vi, li, mi = (np.empty(k, np.int32) for k in (n*3, n*3, n))
    mesh.loop_triangles.foreach_get('vertices', vi)
    mesh.loop_triangles.foreach_get('loops', li)
    mesh.loop_triangles.foreach_get('material_index', mi)
    co, no = np.empty(len(mesh.vertices)*3, np.float32), np.empty(len(mesh.loops)*3, np.float32)
    mesh.vertices.foreach_get('co', co)
    mesh.corner_normals.foreach_get('vector', no)
    tone = np.array([m.diffuse_color[:3] for m in o.data.materials]).clip(0, 1)
    me.to_mesh_clear()
    return co.reshape(-1, 3)[vi], no.reshape(-1, 3)[li], tone[np.repeat(mi, 3)]


main()
