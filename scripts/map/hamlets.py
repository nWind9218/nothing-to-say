"""Place all six stretches at their game coordinates, in separate Blender scenes."""
import bpy
from mathutils import Vector
from math import pi, sin, cos


def group(sc, name):
    col = bpy.data.collections.new(name)
    sc.collection.children.link(col)
    return col


def build_scenes(plan, first):
    models = {o.name:o.data for o in first.objects if o.name.startswith('wharf')}
    assert len(models) == 6
    for obj in list(first.objects):
        if obj.name in models:
            bpy.data.objects.remove(obj, do_unlink=True)
    names = ['Nhà canh', 'Sạp trái cây', 'Lò gốm', 'Kho lúa', 'Guồng gió', 'Thủy đình']
    for i,(name,meters,seed,sites,stops) in enumerate(plan):
        prefix = 'M'+str(i+1)
        title = prefix+' · '+name+' · '+str(meters)+' m'
        sc = first if not i else bpy.data.scenes.new(title)
        sc.name = title
        sc['seed'],sc['meters'] = seed,meters
        sc.unit_settings.scale_length = 1
        col = group(sc,prefix+' · Xóm ven sông')
        for model,s,x,y,yaw,r in sites:
            o = bpy.data.objects.new(prefix+' · '+names[i]+' · '+str(s)+' m', models[model])
            col.objects.link(o)
            o.location = (x,y,.81)
            o.rotation_euler.z = yaw
            o['s'] = float(s)
        cameras = group(sc,prefix+' · Góc máy')
        for kind,s,x,y,a,r in stops:
            label = {'rest':'Trạm','start':'Xuất phát','finish':'Đích'}[kind]
            data = bpy.data.cameras.new(label)
            data.lens = 38
            data.clip_end = 3600
            o = bpy.data.objects.new(prefix+' · '+label+' '+str(s)+' m',data)
            cameras.objects.link(o)
            fwd = Vector((sin(a),-cos(a),0))
            side = Vector((cos(a),sin(a),0))
            o.location = Vector((x,y,7))-fwd*8-side*2
            o.rotation_euler = (fwd*23+side*3+Vector((0,0,-5.8))).to_track_quat('-Z','Y').to_euler()
            if kind == 'start':
                sc.camera = o
        lamp = bpy.data.lights.new(prefix+' · Nắng', 'SUN')
        lamp.energy = 2.2
        lamp.angle = .14
        lamp.color = (1,.88,.66)
        sun = bpy.data.objects.new(lamp.name,lamp)
        cameras.objects.link(sun)
        sun.location.z = 20
        sun.rotation_euler = (.48,-.43,-.34)
    print('Màn', len(plan), 'Tuyến', sum(x[1] for x in plan),'m', 'Xóm', sum(len(x[3]) for x in plan))
