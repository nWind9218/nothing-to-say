"""Blender viewport colors, width markers and two inspection cameras per level."""
import bpy
import json
from mathutils import Vector


def studio_preview():
    for mesh in bpy.data.meshes:
        layer = mesh.color_attributes.get('Color')
        if not layer or layer.domain!='CORNER': continue
        # glTF multiplies COLOR_0 by the base colour. Workbench only reads
        # the active attribute. Leave Color intact for the imported nodes.
        tints = []
        for mat in mesh.materials:
            name = mat.name.split('.')[0]
            if len(name)==7 and name.startswith('c') and all(t in '0123456789abcdef' for t in name[1:]):
                rgb = tuple(int(name[i:i+2],16)/255 for i in [1,3,5])
            else:
                rgb = (1,1,1)
            tints.append(rgb)
        preview = mesh.color_attributes.get('BenTre') or mesh.color_attributes.new(name='BenTre',type='BYTE_COLOR',domain='CORNER')
        source = mesh.color_attributes['Color']
        colors = [0.0]*(4*len(mesh.loops))
        source.data.foreach_get('color_srgb',colors)
        for f in mesh.polygons:
            r,g,b = tints[f.material_index]
            # Workbench ignores texture alpha. Keep decals the colour of the
            # river instead of drawing opaque white quads over the channel.
            mat = mesh.materials[f.material_index].name
            if mat.startswith(('pic','fx-','vx','luoi')) and -.08 < f.center.z < .24:
                r,g,b = (.24,.62,.53) if mesh.name!='waves' else (.72,.98,.88)
            if min(r,g,b)>.995: continue
            for j in f.loop_indices:
                colors[j*4]*=r
                colors[j*4+1]*=g
                colors[j*4+2]*=b
        preview.data.foreach_set('color_srgb',colors)
        mesh.color_attributes.active_color_name = 'BenTre'
        mesh.update()

    for sc in bpy.data.scenes:
        prefix = sc.name.split(' · ')[0]
        for o in sc.objects:
            if o.get('kind')=='narrow':
                params = json.loads(o['params'])
                # Only an actual pinch has mangrove roots in the template.
                quiet = params.get('role') not in (None,'pinchChute')
                o.hide_viewport = o.hide_render = quiet
                if not quiet:
                    o.scale.x = params['width']/10
                    o.scale.y = (o['end']-o['s'])/20
        cameras = bpy.data.collections[prefix+' · Góc máy']
        river = next(o.data.splines[0].points for o in sc.objects if o.type=='CURVE')
        def at(i):
            return Vector(river[i].co[:3])
        def aim(name,origin,target):
            label = prefix+' · '+name
            cam = cameras.objects.get(label)
            if not cam:
                cam = bpy.data.objects.new(label,bpy.data.cameras.new(label))
                cameras.objects.link(cam)
            cam.location = origin
            cam.rotation_euler = (target-origin).to_track_quat('-Z','Y').to_euler()
            cam.data.clip_end = 5000
            return cam
        def chainage(obj):
            return obj['s']
        start = min(bpy.data.collections[prefix+' · Xóm ven sông'].objects,key=chainage)
        s = int(start['s'])
        p = at(s)
        origin = at(s-24) + Vector((0,0,14))
        cam = aim('Xóm đầu rạch',origin,p.lerp(start.location,.41)+Vector((0,0,1.2)))
        cam.data.lens = 30
        sc.camera = cam
        coords = [p.co for p in river]
        x0,x1 = min(q.x for q in coords),max(q.x for q in coords)
        y0,y1 = min(q.y for q in coords),max(q.y for q in coords)
        mid = Vector(((x0+x1)*.5,(y0+y1)*.5,0))
        top = aim('Toàn tuyến',mid+Vector((0,0,2000)),mid)
        top.data.type = 'ORTHO'
        top.data.ortho_scale=max(x1-x0+90,(y1-y0+90)*16/9)
        # Distant rice fields continue past the detailed strip, below the river bed.
        if not sc.objects.get(prefix+' · Đồng xa'):
            mesh = bpy.data.meshes.new(prefix+' · Đồng xa')
            mesh.from_pydata([(x,y,0) for x,y in [(-2100,-2100),(2100,-2100),(2100,2100),(-2100,2100)]],[],[(0,1,2,3)])
            mesh.materials.append(bpy.data.materials['Rạch dừa · màu địa hình'])
            field = mesh.color_attributes.new(name='Mau',type='BYTE_COLOR',domain='POINT')
            for item in field.data:
                item.color_srgb = (.66,.74,.33,1)
            far = bpy.data.objects.new(mesh.name,mesh)
            sc.collection.objects.link(far)
            far.location = mid+Vector((0,0,-3.4))
            far.hide_select = True
        sc.world.color = (.52,.76,.72)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                v = area.spaces.active
                v.clip_end=5000
                v.shading.color_type='VERTEX'
                v.shading.background_type='WORLD'
                v.shading.show_specular_highlight=False
                v.region_3d.view_perspective='CAMERA'
                v.overlay.show_overlays=False
