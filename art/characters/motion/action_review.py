"""Build the editable motion preview with Blender 4.5 after action_review.mjs."""
from pathlib import Path
import gzip
import json
import struct
from math import sin, cos, pi
import numpy as np
import bpy
from mathutils import Vector, Quaternion

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'dist'

def stage(scene):
    scene.frame_start, scene.frame_end = 1, 396
    scene.render.fps = 60
    scene.render.resolution_x, scene.render.resolution_y = 1280, 720
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.world = bpy.data.worlds.new('Sông • Ánh sáng')
    scene.world.color = (.61, .74, .89)
    sun = bpy.data.lights.new('Nắng chiều', 'SUN')
    sun.energy, sun.angle = 2.4, .17
    lamp = bpy.data.objects.new('Nắng chiều', sun)
    scene.collection.objects.link(lamp)
    lamp.rotation_euler = (.47, -.48, .25)
    lamp.location = (0,0,5)
    def shot(name, eye, aim, span):
        cam = bpy.data.cameras.new(name)
        cam.type, cam.ortho_scale = 'ORTHO', span
        body = bpy.data.objects.new(name,cam)
        scene.collection.objects.link(body)
        body.location = eye
        body.rotation_euler = (Vector(aim)-body.location).to_track_quat('-Z','Y').to_euler()
        return body
    whole = shot('01 • Toàn xuồng', (4.5,-8,5.5), (0,0,.47), 6.35)
    bow = shot('02 • Mũi xuồng', (-3.6,-5,3.7), (-1.57,0,.51), 3.7)
    stern = shot('03 • Dây khởi động', (4,6,3.4), (1.47,0,.72), 3.55)
    reverse = shot('04 • Mạn phải', (-3.6,5,3.7), (-1.57,0,.51), 3.7)
    scene.camera = whole
    for frame,cam in [(1,whole),(91,bow),(182,reverse),(227,stern)]:
        mark = scene.timeline_markers.new(cam.name,frame=frame)
        mark.camera = cam
    sea = bpy.data.meshes.new('Mốc ngập')
    sea.from_pydata([(-12,-12,0),(12,-12,0),(12,12,0),(-12,12,0)],[],[(0,1,2,3)])
    water = bpy.data.objects.new('Mặt nước • z = 0',sea)
    scene.collection.objects.link(water)
    mat = bpy.data.materials.new('Nước')
    mat.use_nodes = True
    node = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    mat.diffuse_color = node.inputs['Base Color'].default_value = (.035,.34,.29,1)
    node.inputs['Roughness'].default_value = .35
    sea.materials.append(mat)
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.shading.type = 'SOLID'
            space.shading.color_type = 'MATERIAL'
            space.shading.show_cavity = True
            space.overlay.show_overlays = False
            space.region_3d.view_perspective = 'CAMERA'
    scene.frame_set(27)

def water_contact(scene, contacts):
    # Clip a duplicate of the same paddle at the fracture plane used by the game.
    blade = next(o for o in scene.objects if o.type=='MESH' and o.name.startswith('P1/prop|Chèo mẫu'))
    shard = bpy.data.objects.new('Lưỡi gãy',blade.data.copy())
    scene.collection.objects.link(shard)
    for v in shard.data.vertices:
        if v.co.z > -.45/2.2:
            v.co.x *= .13
            v.co.y *= .13
            v.co.z = -.45/2.2
        v.co.z += 1.54/2.2
    shard.scale = (0,)*3
    shard.keyframe_insert(data_path='scale',frame=117)
    shard.scale = (1,)*3
    shard.keyframe_insert(data_path='scale',frame=118)
    landed = None
    for f in range(118,256):
        t = (f-118)/60
        z = 1.12 + 1.9*t - 4.905*t*t
        if z<=.08 and landed is None:
            landed = t
            contacts.append([f,-2.05,-.67-2.3*t])
        drift = t-landed if landed else 0
        if landed:
            z = .07+.026*sin(6*t)-.68*max(0,drift-.9)
        shard.location = (-2.05,-.67-2.3*(t-.7*drift),z)
        shard.rotation_euler = (pi/2+.1*sin(3*t), .25*cos(4*t), min(.8,t)*6.7)
        for channel in ['location','rotation_euler']:
            shard.keyframe_insert(data_path=channel,frame=f)
    mat = bpy.data.materials.new('Gợn nước')
    mat.use_nodes = True
    shader = next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    mat.diffuse_color = shader.inputs['Base Color'].default_value = (.42,.88,.78,1)
    for start,x,y in contacts:
        for shift in [0,7]:
            points, faces = [], []
            for j in range(96):
                a = j*pi/48
                r = 1+.025*cos(7*a)+.019*sin(13*a+.28*start)
                w = (.013+.021*(.5+.5*cos(5*a))) * (1 if shift else 1.6)
                for radius,h in [(r-w,0),(r,.018),(r+w,0)]:
                    points.append((radius*cos(a),.87*radius*sin(a),h))
                k = 3*j
                for a0 in [k,k+1]:
                    faces.append((a0,a0+1,(a0+4)%288,(a0+3)%288))
            m = bpy.data.meshes.new('Gợn')
            m.from_pydata(points,[],faces)
            m.materials.append(mat)
            ob = bpy.data.objects.new('Vệt chạm • ' + str(start), m)
            scene.collection.objects.link(ob)
            for delta in range(-1,45):
                f = delta/44
                radius = .05+.66*(1-(1-f)**2)
                ob.location = (x+f*.34,y,-.012*f*f)
                ob.scale = (radius,radius,1-f) if delta>=0 else (0,0,0)
                for channel in ['location','scale']:
                    ob.keyframe_insert(data_path=channel,frame=start+shift+delta)

def assemble(scene):
    payload = json.loads((OUT/'action-poses.json').read_text(encoding='utf8'))
    raw = gzip.decompress((ROOT/'art/characters/play/trio.bin.gz').read_bytes())
    header = json.loads(raw[4:4 + struct.unpack_from('<I',raw)[0]])
    mats, parts, collections = {}, {}, {}
    for role in ['P1', 'P2', 'NPC', 'stage']:
        collections[role] = bpy.data.collections.new(role)
        scene.collection.children.link(collections[role])
    for src in header['meshes']:
        name = src['role'] + '/' + src['track']
        samples = payload['samples'][name]
        if not any(f[7] for f in samples):
            continue
        count, n = src['count'], src['indexCount']
        vertices = np.frombuffer(raw, '<i2', count*6, src['vertices']).reshape(-1,6)[:,:3] / 11000
        colors = np.frombuffer(raw, 'u1', count*12, src['vertices']).reshape(-1,12)[:,9:12]
        idx = np.frombuffer(raw, '<u2', n, src['indices']).astype(np.int32)
        mesh = bpy.data.meshes.new(name)
        mesh.vertices.add(count)
        mesh.vertices.foreach_set('co', np.float32(vertices).ravel())
        mesh.loops.add(n)
        mesh.loops.foreach_set('vertex_index', idx)
        mesh.polygons.add(n//3)
        mesh.polygons.foreach_set('loop_start',np.arange(0,n,3,dtype=np.int32))
        mesh.update()
        palette, ids = np.unique(colors[idx[::3]], axis=0, return_inverse=True)
        for col in palette:
            key = bytes(col).hex()
            if key not in mats:
                mat = mats[key] = bpy.data.materials.new(key)
                mat.use_nodes = True
                shader = next(node for node in mat.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
                mat.diffuse_color = shader.inputs['Base Color'].default_value = (*list(col / 255),1.)
                shader.inputs['Roughness'].default_value = .64
            mesh.materials.append(mats[key])
        mesh.polygons.foreach_set('material_index',ids.astype(np.int32).ravel())
        mesh.polygons.foreach_set('use_smooth',np.ones(n//3,dtype=bool))
        obj = bpy.data.objects.new(name,mesh)
        coll = collections[src['role']]
        coll.objects.link(obj)
        if name not in parts:
            track = bpy.data.objects.new(name + ' · pose',None)
            track.empty_display_size = .04
            coll.objects.link(track)
            parts[name] = track
            track.rotation_mode = 'QUATERNION'
            previous = None
            for i,f in enumerate(samples):
                if i > 0 and i+1 < len(samples) and samples[i-1] == f == samples[i+1]:
                    continue
                q = Quaternion((f[6], *f[3:6]))
                if previous and q.dot(previous) < 0:
                    q.negate()
                previous = q
                track.location = Vector(f[:3])/2.2
                track.rotation_quaternion = q
                track.scale = f[7:10]
                for channel in ['location','rotation_quaternion','scale']:
                    track.keyframe_insert(data_path=channel,frame=i+1)
            for curve in track.animation_data.action.fcurves:
                for k in curve.keyframe_points:
                    k.interpolation = 'LINEAR'
        obj.parent = parts[name]
    water_contact(scene,payload['contacts'])
    for i, title in payload['marks'].items():
        scene.timeline_markers.new(title,frame=int(i))
    scene.frame_set(27)
    print('Animated tracks',len(parts),'materials',len(mats))

scene = bpy.context.scene
assert scene.objects.get('Nhịp • Motion controls')
if not scene.objects.get('Mặt nước • z = 0'):
    stage(scene)
assemble(scene)
scene.render.filepath = '//Action-Review.png'
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Nothing-to-Say-Actions.blend'),compress=True)
