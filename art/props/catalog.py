"""Blender --background --factory-startup --python art/props/catalog.py

Import the actual GLBs, group their articulated nodes and render the inventory.
The contact sheet fits each object independently. The underlying GLBs stay in metres.
"""
from pathlib import Path
import os
import math
import bpy
from mathutils import Vector

if not bpy.app.background:
    raise RuntimeError("Chạy catalog.py bằng Blender --background để giữ nguyên cảnh đang mở.")

BASE = Path(__file__).resolve().parent
items = [
    ('duck','Vịt con',.70,.36), ('buffalo','Trâu nước',-.42,.33),
    ('rock','Đá rêu',.57,.46), ('log','Gỗ trôi',-.54,.48), ('gate-pier','Kè đá',.72,.5),
    ('station','Trạm nghỉ',.55,.48), ('stilt-house','Nhà sàn',-.55,.38),
    ('shop-boat','Ghe hàng',1.06,.50), ('pipe','Ống xả',.65,.41), ('raft','Bè chuối',-.90,.53),
    ('palm','Dừa',.73,.36),('banana','Chuối',-.74,.38),('reed','Sậy',.52,.24),
    ('hyacinth','Lục bình',.52,.52),('buoy','Phao trạm',.55,.33),
]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = int(os.environ.get('PROP_SAMPLES', '8'))
scene.cycles.max_bounces = 3
scene.cycles.use_denoising = True
scene.render.resolution_x = 2200
scene.render.resolution_y = 1550
scene.render.resolution_percentage = int(os.environ.get('PROP_RES', '100'))
scene.render.film_transparent = False
scene.view_settings.view_transform = 'Standard'
scene.render.filepath = os.environ.get('PROP_PREVIEW', str(BASE/'catalog.png'))
scene.world = bpy.data.worlds.new('Soft sky')
scene.world.use_nodes = True
bg = next(n for n in scene.world.node_tree.nodes if n.type == 'BACKGROUND')
bg.inputs[0].default_value = (.81,.91,1,1)
bg.inputs[1].default_value = .69
bpy.ops.object.camera_add(location=(0,0,24))
camera = scene.camera = bpy.context.object
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 16.5

def color(hex_code):
    return tuple((int(hex_code[i:i+2],16)/255)**2.2 for i in (0,2,4)) + (1,)

def flat(name, code):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    out = next(n for n in nodes if n.type == 'OUTPUT_MATERIAL')
    em = nodes.new('ShaderNodeEmission')
    em.inputs[0].default_value = color(code)
    m.node_tree.links.new(em.outputs[0], out.inputs[0])
    return m

def obj(data, mat, xyz):
    item = bpy.data.objects.new(data.name, data)
    scene.collection.objects.link(item)
    item.location = xyz
    item.data.materials.append(mat)
    item.visible_shadow = False
    item.visible_diffuse = False
    item.visible_glossy = False
    return item

def polygon(points, mat, xyz):
    mesh = bpy.data.meshes.new(mat.name)
    mesh.from_pydata(points,[],[list(range(len(points)))])
    return obj(mesh,mat,xyz)

def card(x,y,w,h,r,mat,z):
    points = []
    for k, (cx,cy) in enumerate([(w-r,h-r),(-w+r,h-r),(-w+r,-h+r),(w-r,-h+r)]):
        for j in range(9):
            a = (k+j/8)*math.pi/2
            points.append((cx+r*math.cos(a),cy+r*math.sin(a),0))
    polygon(points,mat,(x,y,z))

def face(font):
    root = Path(os.environ.get('WINDIR','C:/Windows'))/'Fonts'/font
    return bpy.data.fonts.load(str(root)) if root.is_file() else bpy.data.fonts[0]

regular, bold = face('segoeui.ttf'), face('segoeuib.ttf')
def label(x,y,text,size,mat,weight=regular,align='LEFT'):
    data=bpy.data.curves.new(text,type='FONT')
    data.font=weight
    data.body=text
    data.size=size
    data.align_x=align
    data.align_y='CENTER'
    obj(data,mat,(x,y,5))

ink = flat('Sông','13364A')
teal = flat('Mực','356076')
light = flat('Giấy','F4F4E8')
warm = flat('Nắng','FFBF47')
aqua = flat('Nước','A2DEDF')
foam = flat('Sóng','DCF2E8')
card(0,0,8.6,6,.1,ink,-6)
label(-7.94,5.275,'Bến sông',.656,light,bold)
label(-4.69,5.194,'HAI NGƯỜI MỘT XUỒNG',.258,warm,bold)
label(7.94,5.427,'15 ĐẠO CỤ     /     GLB',.265,light,bold,'RIGHT')
label(7.94,5.131,'Mỗi mẫu được phóng vừa khung',.203,aqua,regular,'RIGHT')

for i,(name,title,yaw,pitch) in enumerate(items):
    x = (i%5 - 2)*3.206
    y = 3.235-(i//5)*3.463
    card(x,y,1.53,1.656,.155,light,-5)
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(BASE/'glb'/(name+'.glb')))
    pieces = set(bpy.data.objects)-before
    meshes = [o for o in pieces if o.type=='MESH']
    total = sum(len(o.data.polygons) for o in meshes)
    root = bpy.data.objects.new(name+' · group',None)
    scene.collection.objects.link(root)
    for o in pieces:
        if not o.parent:
            o.parent=root
    view = Vector((math.sin(yaw)*math.cos(pitch),math.cos(yaw)*math.cos(pitch),math.sin(pitch)))
    root.rotation_mode = 'QUATERNION'
    root.rotation_quaternion = view.to_track_quat('Z','Y').inverted()
    bpy.context.view_layer.update()
    verts = [o.matrix_world @ v.co for o in meshes for v in o.data.vertices]
    xs,ys,zs = zip(*verts)
    scale = min(2.66/(max(xs)-min(xs)),2.15/(max(ys)-min(ys)))
    root.scale = (scale,)*3
    root.location = (x-scale*(max(xs)+min(xs))/2, y+.225-scale*(max(ys)+min(ys))/2,0)
    # A quiet waterline behind the object keeps the submerged geometry visible.
    for k,(w,h,mat) in enumerate([(1.18,.225,foam),(.976,.165,aqua)]):
        pts = [(math.cos(a*math.tau/64)*w,math.sin(a*math.tau/64)*h,0) for a in range(64)]
        low = y+.225-scale*(max(ys)-min(ys))/2
        polygon(pts,mat,(x,low+.157,-4+.015*k))
    label(x-1.326,y+1.433,f'{i+1:02}',.177,teal,bold)
    label(x+1.325,y+1.433,f'{total:,}'.replace(',','.')+' tam giác',.193,teal,bold,'RIGHT')
    label(x,y-1.054,title,.352,ink,bold,'CENTER')
    label(x,y-1.37,name+'.glb',.216,teal,bold,'CENTER')
    print('MODEL',name,total,flush=True)

for a,energy,spread in [((-3,5,6),1.45,.24),((3,2,-2),1.2,.29)]:
    bpy.ops.object.light_add(type='SUN', location=a)
    lamp=bpy.context.object
    lamp.rotation_euler = Vector(a).to_track_quat('Z','Y').to_euler()
    lamp.data.energy = energy
    lamp.data.angle = spread
bpy.ops.render.render(write_still=True)
