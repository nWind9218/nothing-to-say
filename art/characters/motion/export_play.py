"""Export the same baked, rigid-weight rig poses to the local WebGL review player."""
import gzip
import json
from pathlib import Path
import struct
import sys

import bpy
import numpy as np
from mathutils import Vector, Quaternion

sys.path.insert(0, str(Path(__file__).resolve().parent))
import animate as anim
import skiff


def mesh_parts(obj):
    data = obj.data
    data.calc_loop_triangles()
    triangles = data.loop_triangles
    indices = np.empty(len(triangles)*3, dtype=np.int32)
    triangles.foreach_get('vertices', indices)
    indices = indices.reshape(-1, 3)
    mats = np.empty(len(triangles), dtype=np.int32)
    triangles.foreach_get('material_index', mats)
    colors = np.array([m.diffuse_color[:3] for m in data.materials])
    positions = np.empty(len(data.vertices)*3, dtype=np.float32)
    normals = np.empty_like(positions)
    data.vertices.foreach_get('co', positions)
    data.vertices.foreach_get('normal', normals)
    positions, normals = positions.reshape(-1, 3), normals.reshape(-1, 3)
    groups = [g.name for g in obj.vertex_groups]
    if groups:
        weights = np.array([v.groups[0].group for v in data.vertices])
        ids = weights[indices[:, 0]]
        assert np.all(weights[indices] == ids[:, None]), obj.name
    else:
        ids = np.zeros(len(indices))
    for group, bone in enumerate(groups or [None]):
        take = ids == group
        # Split at material seams. The authored normals remain smooth.
        pair = indices[take] + mats[take, None]*len(positions)
        unique, mapping = np.unique(pair.ravel(), return_inverse=True)
        vi = unique % len(positions)
        assert len(unique) < 65536 and np.abs(positions[vi]).max() < 6.55
        v = np.empty((len(unique), 12), dtype=np.uint8)
        v[:, :6].view('<i2')[:] = np.rint(positions[vi]*5000)
        v[:, 6:9].view('i1')[:] = np.rint(normals[vi]*127)
        v[:, 9:] = np.rint(colors[unique//len(positions)].clip(0, 1)*255)
        yield bone, v, mapping.astype('<u2')


def pack(out):
    anim.setup(bpy.context.scene)
    header = {'meshes': [], 'clips': {}}
    payload = bytearray()
    offsets = []

    def append(record, key, data):
        offsets.append((record, key))
        record[key] = len(payload)
        payload.extend(data.tobytes())
        payload.extend(bytes(-len(payload) % 4))

    for role in anim.ROLES:
        tracks = {}
        rig = anim.rigs[role]
        rest = {b.name: b.matrix_local.inverted() for b in rig.data.bones}
        for obj in rig.children:
            label = obj.name.split(' · ', 1)[1]
            if label in ('Gối mẫu', 'Dây ga mẫu'):
                continue
            switch = label in anim.parts[role]
            for bone, v, idx in mesh_parts(obj):
                key = (bone or 'prop')+'|'+label if switch or not bone else bone
                tracks[key] = bone, label, switch
                item = dict(role=role, track=key, count=len(v), indexCount=len(idx))
                header['meshes'].append(item)
                append(item, 'vertices', v)
                append(item, 'indices', idx)
        for name, length in anim.LENGTH[role].items():
            times = [f/anim.FPS for f in anim.sample_frames(length)]
            clip = dict(duration=abs(length), loop=length < 0, times=times, tracks={})
            header['clips'][role+'.'+name] = clip
            rows = {key: [] for key in tracks}
            for t in times:
                p, shown, props = anim.clip_frame(role, name, t)
                matrices = anim.forward(role, p)
                deformed = {k: (m @ rest[k]).decompose() for k, m in matrices.items()}
                for key, (bone, label, switch) in tracks.items():
                    if bone:
                        pos, q, scale = deformed[bone]
                    else:
                        pos, q, z = props.get(label, (Vector(), Quaternion(), 1.))
                        scale = (1., 1., z)
                    if switch and label not in shown:
                        scale = (0.,)*3
                    rows[key].append((*pos, q.x, q.y, q.z, q.w, *scale))
            for key, values in rows.items():
                append(clip['tracks'], key, np.asarray(values, dtype='<f4'))
    header['anchors'] = {role:{b.name:list(b.head_local) for b in rig.data.bones}
                         for role,rig in anim.rigs.items()}
    boat = skiff.build()
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    for obj in boat.objects:
        for _, v, idx in mesh_parts(obj.evaluated_get(graph)):
            item = dict(role='stage', track=obj['part'], count=len(v), indexCount=len(idx))
            header['meshes'].append(item)
            append(item, 'vertices', v)
            append(item, 'indices', idx)
    size = 0
    while True:
        raw = json.dumps(header, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
        raw += b' ' * (-len(raw) % 4)
        change = 4 + len(raw) - size
        if not change:
            break
        for obj, k in offsets:
            obj[k] += change
        size += change
    out.parent.mkdir(exist_ok=True)
    out.write_bytes(gzip.compress(struct.pack('<I', len(raw))+raw+payload, compresslevel=6, mtime=0))
    print('Packed', len(header['meshes']), 'meshes,', len(header['clips']), 'clips,', out.stat().st_size, 'bytes')


if __name__ == '__main__':
    pack(Path(__file__).resolve().parents[1] / 'play' / 'trio.bin.gz')
