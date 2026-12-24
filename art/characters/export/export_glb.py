"""Export one skinned GLB per character and detail level for Babylon.js.

blender --background --factory-startup art/characters/Trio.blend \
    --python art/characters/export/export_glb.py -- <output folder>

The motion comes from ../motion/animate.py, the sampler behind trio.bin.gz.
Nothing is saved back to the .blend file.

Faces, hand shapes and props are separate nodes switched by a STEP scale track
(1 shown, 0 hidden). Every clip keys every switch, so no state leaks between
clips. Stage-only stand-ins (seat, knee, gunwale, throttle cable) are left out.
"""
import json
import struct
import sys
import time
from pathlib import Path

import bpy
import numpy as np
from mathutils import Quaternion, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'motion'))
import animate as anim

LODS = {'': 45000, '.lod1': 22000}
SKIP = {'Gối mẫu', 'Dây ga mẫu', 'Ghế mẫu', 'Mép mạn mẫu'}
FLOOR = 48
# Thin double shells tear when they collapse, so the light version keeps these.
KEEP = {'Nón & kính'}


def reduced(obj, ratio):
    """Corners of obj after decimation: positions, normals, colours, bones."""
    copy = obj.copy()
    copy.data = obj.data.copy()
    copy.modifiers.clear()
    copy.parent = None
    copy.animation_data_clear()
    copy.hide_viewport = copy.hide_render = False
    bpy.context.scene.collection.objects.link(copy)
    if ratio < 1:
        mod = copy.modifiers.new('LOD', 'DECIMATE')
        mod.ratio = ratio
        mod.use_collapse_triangulate = True
    bpy.context.view_layer.update()
    ev = copy.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = ev.to_mesh()
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    vi, li, mi = np.empty(n*3, np.int32), np.empty(n*3, np.int32), np.empty(n, np.int32)
    me.loop_triangles.foreach_get('vertices', vi)
    me.loop_triangles.foreach_get('loops', li)
    me.loop_triangles.foreach_get('material_index', mi)
    co = np.empty(len(me.vertices)*3, np.float32)
    no = np.empty(len(me.loops)*3, np.float32)
    me.vertices.foreach_get('co', co)
    me.corner_normals.foreach_get('vector', no)
    colours = np.array([m.diffuse_color[:3] for m in obj.data.materials]).clip(0, 1)
    names = [g.name for g in obj.vertex_groups]
    bones = None
    if names:
        bones = np.array([max(v.groups, key=lambda g: g.weight).group for v in me.vertices])[vi]
    out = (co.reshape(-1, 3)[vi], no.reshape(-1, 3)[li], colours[np.repeat(mi, 3)], bones, names)
    ev.to_mesh_clear()
    data = copy.data
    bpy.data.objects.remove(copy)
    bpy.data.meshes.remove(data)
    return out


def weld(pos, nor, col, joint=None):
    """Share identical corners and drop triangles that collapsed to a line."""
    c16 = np.rint(col*65535).astype(np.uint16)
    cols = [np.rint(pos*20000), np.rint(nor*127), c16]
    if joint is not None:
        cols.append(joint[:, None])
    key = np.hstack([c.astype(np.int64) for c in cols])
    _, first, index = np.unique(key, axis=0, return_index=True, return_inverse=True)
    tri = index.ravel().reshape(-1, 3)
    good = (tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])
    normal = nor[first]
    size = np.linalg.norm(normal, axis=1, keepdims=True)
    normal = np.where(size > 1e-6, normal/np.maximum(size, 1e-6), (0, 0, 1))
    return (pos[first].astype('<f4'), normal.astype('<f4'), c16[first],
            None if joint is None else joint[first], tri[good].ravel())


class Glb:
    def __init__(self):
        self.bin = bytearray()
        self.doc = dict(asset=dict(version='2.0', generator='Nothing to Say export_glb.py'),
                        scene=0, scenes=[], nodes=[], meshes=[], accessors=[], bufferViews=[],
                        materials=[], skins=[], animations=[])

    def add(self, key, item):
        self.doc[key].append(item)
        return len(self.doc[key])-1

    def accessor(self, data, kind, target=None, bounds=False, normalized=False):
        code = {'f4': 5126, 'u2': 5123, 'u4': 5125, 'u1': 5121}[data.dtype.str[1:]]
        raw = np.ascontiguousarray(data)
        view = dict(buffer=0, byteOffset=len(self.bin), byteLength=raw.nbytes)
        if target:
            view['target'] = target
        if target == 34962:
            view['byteStride'] = raw.strides[0]
        self.bin += raw.tobytes()
        self.bin += bytes(-len(self.bin) % 4)
        item = dict(bufferView=self.add('bufferViews', view), componentType=code,
                    count=len(raw), type=kind)
        if normalized:
            item['normalized'] = True
        if bounds:
            table = raw.reshape(len(raw), -1)
            item['min'], item['max'] = table.min(0).tolist(), table.max(0).tolist()
        return self.add('accessors', item)

    def mesh(self, name, pos, nor, col, joint, idx, material):
        rgba = np.hstack([col, np.full((len(col), 1), 65535, np.uint16)])
        attr = dict(POSITION=self.accessor(pos, 'VEC3', 34962, True),
                    NORMAL=self.accessor(nor, 'VEC3', 34962),
                    COLOR_0=self.accessor(rgba, 'VEC4', 34962, normalized=True))
        if joint is not None:
            j, w = np.zeros((2, len(pos), 4), np.uint8)
            j[:, 0], w[:, 0] = joint, 255
            attr['JOINTS_0'] = self.accessor(j, 'VEC4', 34962)
            attr['WEIGHTS_0'] = self.accessor(w, 'VEC4', 34962, normalized=True)
        idx = idx.astype('<u2' if len(pos) < 65535 else '<u4')
        return self.add('meshes', dict(name=name, primitives=[dict(
            attributes=attr, indices=self.accessor(idx, 'SCALAR', 34963), material=material)]))

    def save(self, path):
        self.doc['buffers'] = [dict(byteLength=len(self.bin))]
        head = json.dumps(self.doc, ensure_ascii=False, separators=(',', ':')).encode()
        head += b' '*(-len(head) % 4)
        path.write_bytes(struct.pack('<4sII', b'glTF', 2, 28+len(head)+len(self.bin))
                         + struct.pack('<I4s', len(head), b'JSON') + head
                         + struct.pack('<I4s', len(self.bin), b'BIN\0') + self.bin)


def trs(m):
    p, q, _ = m.decompose()
    return [*p], [q.x, q.y, q.z, q.w]


def motion(role, labels):
    """Local joint transforms, switches and prop transforms for every clip."""
    clips = {}
    for name, length in anim.LENGTH[role].items():
        frames = anim.sample_frames(length)
        joints = {n: ([], []) for n, _, _ in anim.rests[role]}
        shown = {label: [] for label in labels}
        props = {label: ([], [], []) for label in labels}
        for f in frames:
            p, visible, prop = anim.clip_frame(role, name, f/anim.FPS)
            for n, _, rest in anim.rests[role]:
                pos, q = p['bones'][n]
                basis = q.to_matrix().to_4x4()
                basis.translation = pos
                t, r = trs(rest @ basis)
                joints[n][0].append(t)
                joints[n][1].append(r)
            for label in labels:
                on = label in visible
                shown[label].append([float(on)]*3)
                pos, q, z = prop.get(label, (Vector(), Quaternion(), 1.))
                props[label][0].append([*pos])
                props[label][1].append([q.x, q.y, q.z, q.w])
                props[label][2].append([float(on), float(on), on*z])
        clips[name] = dict(times=[f/anim.FPS for f in frames], length=length,
                           joints=joints, shown=shown, props=props)
    return clips


def character(role, budget, clips, out):
    g = Glb()
    rig = anim.rigs[role]
    names = [n for n, _, _ in anim.rests[role]]
    objects = [o for o in rig.children if o.type == 'MESH'
               and o.name.split(' · ', 1)[1] not in SKIP]
    for o in objects:
        o.data.calc_loop_triangles()
    count = {o: len(o.data.loop_triangles) for o in objects}
    full = min(1., LODS['']/sum(count.values()))
    kept = [o for o in objects if o.name.split(' · ', 1)[1] in KEEP]
    fixed = sum(count[o] for o in kept)
    ratio = min(1., (budget-full*fixed)/(sum(count.values())-fixed))
    paint = g.add('materials', dict(name='Màu đỉnh', pbrMetallicRoughness=dict(
        baseColorFactor=[1, 1, 1, 1], metallicFactor=0, roughnessFactor=.8)))
    nodes = g.doc['nodes']
    # Blender is Z up. The root turns the whole character to glTF's Y up.
    root = g.add('nodes', dict(name=role, children=[], rotation=[-.5**.5, 0, 0, .5**.5]))
    g.doc['scenes'].append(dict(nodes=[root]))
    node = {}
    for n, parent, rest in anim.rests[role]:
        t, r = trs(rest)
        node[n] = g.add('nodes', dict(name=n, translation=t, rotation=r))
        nodes[node[parent] if parent else root].setdefault('children', []).append(node[n])
    inverse = {n: np.array(rig.data.bones[n].matrix_local.inverted()) for n in names}
    bind = np.array([inverse[n].T.ravel() for n in names], '<f4')
    bind[:, [3, 7, 11]], bind[:, 15] = 0, 1
    skin = g.add('skins', dict(name=role, joints=[node[n] for n in names],
                 skeleton=node[names[0]], inverseBindMatrices=g.accessor(bind, 'MAT4')))
    body, switches, props, triangles = [], {}, {}, 0
    for o in objects:
        label = o.name.split(' · ', 1)[1]
        pos, nor, col, bones, groups = reduced(
            o, full if o in kept else max(ratio, min(1., FLOOR/count[o])))
        if label not in anim.parts[role]:
            assert bones is not None, o.name
            body.append((pos, nor, col, np.array([names.index(x) for x in groups])[bones]))
            continue
        if bones is None:
            *v, idx = weld(pos, nor, col)
            triangles += len(idx)//3
            props[label] = g.add('nodes', dict(name=label, scale=[0., 0., 0.],
                                 mesh=g.mesh(label, *v, idx, paint)))
            nodes[root]['children'].append(props[label])
            continue
        # Weights are rigid, so a switch can hang from its bone without a skin.
        owner = bones.reshape(-1, 3)[:, 0].repeat(3)
        for i, bone in enumerate(groups):
            take = owner == i
            if not take.any():
                continue
            m = inverse[bone]
            *v, idx = weld(pos[take] @ m[:3, :3].T + m[:3, 3], nor[take] @ m[:3, :3].T, col[take])
            if not len(idx):
                continue
            triangles += len(idx)//3
            key = g.add('nodes', dict(name=label+' | '+bone, scale=[0., 0., 0.],
                        mesh=g.mesh(label, *v, idx, paint)))
            switches.setdefault(label, []).append(key)
            nodes[node[bone]].setdefault('children', []).append(key)
    *v, idx = weld(*(np.concatenate(x) for x in zip(*body)))
    triangles += len(idx)//3
    g.doc['scenes'][0]['nodes'].append(g.add('nodes', dict(
        name='Thân', mesh=g.mesh('Thân', *v, idx, paint), skin=skin)))

    clocks = {}
    for name, clip in clips.items():
        a = dict(name=role+'.'+name, samplers=[], channels=[],
                 extras=dict(loop=clip['length'] < 0, seconds=abs(clip['length'])))
        times = np.array(clip['times'], '<f4')

        def key(target, path, rows, step=False):
            data = np.array(rows, '<f4')
            if path == 'rotation':
                data /= np.linalg.norm(data, axis=1, keepdims=True)
                for i in range(1, len(data)):
                    if data[i] @ data[i-1] < 0:
                        data[i] *= -1
            keep = np.ones(len(data), bool)
            if np.ptp(data, axis=0).max() < 1e-6:
                keep[1:-1] = False
            elif step:
                keep = np.r_[True, np.any(data[1:] != data[:-1], axis=1)]
                keep[-1] = True
            at = times[keep]
            if at.tobytes() not in clocks:
                clocks[at.tobytes()] = g.accessor(at, 'SCALAR', bounds=True)
            a['samplers'].append(dict(input=clocks[at.tobytes()],
                interpolation='STEP' if step else 'LINEAR',
                output=g.accessor(data[keep], 'VEC4' if path == 'rotation' else 'VEC3')))
            a['channels'].append(dict(sampler=len(a['samplers'])-1,
                                      target=dict(node=target, path=path)))

        for n, (t, r) in clip['joints'].items():
            key(node[n], 'translation', t)
            key(node[n], 'rotation', r)
        for label, targets in switches.items():
            for target in targets:
                key(target, 'scale', clip['shown'][label], True)
        for label, target in props.items():
            t, r, s = clip['props'][label]
            key(target, 'translation', t)
            key(target, 'rotation', r)
            key(target, 'scale', s, True)
        g.doc['animations'].append(a)
    g.save(out)
    print('GLB', out.name, 'tris', sum(count.values()), '->', triangles,
          'clips', len(clips), 'MB', round(out.stat().st_size/1e6, 2), flush=True)


def main():
    out = Path(sys.argv[sys.argv.index('--')+1])
    out.mkdir(parents=True, exist_ok=True)
    assert Path(bpy.data.filepath).name == 'Trio.blend'
    start = time.time()
    anim.setup(bpy.context.scene)
    for role in anim.ROLES:
        clips = motion(role, [x for x in anim.parts[role] if x not in SKIP])
        for suffix, budget in LODS.items():
            character(role, budget, clips, out/(role+suffix+'.glb'))
    print('seconds', round(time.time()-start, 1))


if __name__ == '__main__':
    main()
