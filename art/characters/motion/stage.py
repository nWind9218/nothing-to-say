"""Stage the character test on a stylised river. All geometry lives in the blend."""
import bpy
from math import sin, cos, radians, pi
from mathutils import Vector

INK = '123d48'
TEAL = '127c78'
SUN = 'ffb63f'
RED = 'eb573a'
CREAM = 'ffedb6'
FOAM = 'd5fff2'
FPS = 60


def color(h):
    return tuple((int(h[i:i+2], 16)/255)**2.2 for i in (0, 2, 4)) + (1,)


def paint(h):
    name = 'Sông • '+h
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value = color(h)
    shader.inputs['Roughness'].default_value = .68
    mat.diffuse_color = color(h)
    return mat


def river():
    floor = bpy.data.objects['Phông đất nung']
    floor.name = 'Mặt nước'
    floor.location.z = -.27
    mat = paint('66d5c7')
    floor.data.materials[0] = mat
    t = mat.node_tree
    shader = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')
    geom = t.nodes.new('ShaderNodeNewGeometry')
    xy = t.nodes.new('ShaderNodeSeparateXYZ')
    ramp = t.nodes.new('ShaderNodeValToRGB')
    rng = t.nodes.new('ShaderNodeMapRange')
    rng.inputs['From Min'].default_value = -6
    rng.inputs['From Max'].default_value = 28
    ramp.color_ramp.elements[0].color = color('228fa0')
    ramp.color_ramp.elements[1].color = color('ffe7bd')
    for x, h in ((.28,'52c2b8'), (.57,'92d7c4'), (.80,'d6e7be')):
        ramp.color_ramp.elements.new(x).color = color(h)
    t.links.new(geom.outputs['Position'], xy.inputs[0])
    t.links.new(xy.outputs['Y'], rng.inputs['Value'])
    t.links.new(rng.outputs['Result'], ramp.inputs['Fac'])
    for key in ('Base Color', 'Emission Color'):
        t.links.new(ramp.outputs['Color'], shader.inputs[key])
    shader.inputs['Emission Strength'].default_value = 1.08
    shader.inputs['Roughness'].default_value = .95
    for k, n in enumerate([geom, xy, rng, ramp]):
        n.location = (-1200+230*k, 0)


def mesh(name, verts, faces, h, smooth=True):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.materials.append(paint(h))
    obj = bpy.data.objects.new(name, data)
    bpy.data.collections['04   Sông nước • cảnh diễn'].objects.link(obj)
    if smooth:
        data.polygons.foreach_set('use_smooth', [True]*len(data.polygons))
    return obj


def egg(name, pos, size, h, angle=0):
    # Reuse a rounded primitive and its material for the repeated small details.
    if h not in balls:
        n, m = 20, 12
        verts = [(sin(pi*i/m)*cos(2*pi*j/n), sin(pi*i/m)*sin(2*pi*j/n), cos(pi*i/m))
                 for i in range(m+1) for j in range(n)]
        faces = [(i*n+j, (i+1)*n+j, (i+1)*n+(j+1)%n, i*n+(j+1)%n)
                 for i in range(m) for j in range(n)]
        obj = mesh(name, verts, faces, h)
        balls[h] = obj.data
    else:
        obj = bpy.data.objects.new(name, balls[h])
        bpy.data.collections['04   Sông nước • cảnh diễn'].objects.link(obj)
    obj.location = pos
    obj.scale = size
    obj.rotation_euler.y = radians(angle)
    return obj


def hull(name, depth, height, rise, half, h, edge=0):
    # Five parallel strakes follow the same sheer curve, with lifted tips.
    v, f = [], []
    for i in range(65):
        u = i/32-1
        z = rise+abs(u)**4*(.66 if u < 0 else .4)
        w = depth*(1-.89*abs(u)**5)
        x = u*half
        lo, hi = -w,w
        if edge>0: lo=max(0,w-.12)
        if edge<0: hi=min(0,-w+.12)
        v.extend(((x,lo,z), (x,hi,z), (x,hi,z+height), (x,lo,z+height)))
        if i:
            n = i*4
            for j in range(4):
                a, b = n+j, n+(j+1)%4
                f.append((a-4, b-4, b, a))
    f.extend(((0,3,2,1),(256,257,258,259)))
    o = mesh(name, v, f, h, False)
    bevel = o.modifiers.new('Mài cạnh', 'BEVEL')
    bevel.width = min(.034, height*.3)
    bevel.segments = 3
    return o


def boat():
    hull('Ván bụng', .71, .56, -.45, 5.68, INK)
    hull('Sơn mạn', .75, .26, -.14, 5.72, TEAL)
    hull('Đường chỉ', .77, .065, .015, 5.74, CREAM)
    for side in (-1,1):
        hull('Mạn son', .82, .102, .12, 5.8, RED, side)
        hull('Gờ tre', .84, .052, .218, 5.81, SUN, side)
    for x in [-4.65, -3.9, -2.43, -1.45, 0, 1.45, 2.43, 3.9, 4.65]:
        z = -.05 + (abs(x)/5.72)**4*(.66 if x < 0 else .4)
        egg('Đinh tán', (x, -.757*(1-.89*(abs(x)/5.72)**5), z), (.041,.023,.041), SUN)
    for x in (-5.12, 5.12):
        for dx in (-.08,.08):
            u = (x+dx)/5.74
            z = .15+u**4*(.66 if x < 0 else .4)
            egg('Đai mây', (x+dx,0,z), (.072,.47,.22), CREAM, 12)
    # Outboard motor and starter pulley.
    egg('Chân máy', (4.50,-.05,.69), (.28,.31,.52), INK)
    egg('Máy đuôi', (4.35,-.10,1.12), (.7,.39,.44), RED)
    egg('Viền máy', (4.35,-.10,1.20), (.715,.41,.12), CREAM)
    egg('Ốp trên', (4.35,-.10,1.34), (.61,.39,.235), TEAL)
    egg('Trục kéo', (3.94,-.47,1.23), (.24,.24,.24), INK)
    egg('Mắt kéo', (3.94,-.66,1.23), (.116,.15,.116), SUN)
    for j in range(3):
        egg('Khe máy', (4.40+j*.13,-.464,1.05), (.032,.034,.112), INK, 18)


def fittings(tiller):
    # Leave a clear view of the stern grip, then of the raised leg.
    for o in list(bpy.data.collections['04   Sông nước • cảnh diễn'].objects):
        if o.name.startswith(('Máy đuôi','Chân máy','Ốp trên','Viền máy','Khe máy','Mắt kéo','Trục kéo')):
            xyz = o.location.copy()
            for t, dx in ((14.48,0), (14.50,1.04), (18.98,1.04), (19,0)):
                key(o,t,xyz+Vector((dx,.15*dx,.15*dx)))
    # In the stern close-up the driver is sitting forward. Attach his lever
    # to a deck pivot so the extension cannot run across the guest's face.
    import animate
    n=16
    vs=[(.067*cos(i*2*pi/n),.067*sin(i*2*pi/n),z) for z in (0,1) for i in range(n)]
    fs=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    shaft=mesh('Cần lái',vs,fs,INK)
    joint=egg('Khớp lái',(0,0,0),(.12,)*3,SUN)
    rows=[]
    for f,pin in tiller:
        t=f/FPS
        base=Vector((2.99,-.69,.24) if 14.50<=t<16.75 else
                    (5.14,-.23,1.25) if 16.75<=t<19 else (4.10,-.39,1.10))
        diff=(pin-base) if pin is not None else Vector((0,0,1))
        rows.append((base,diff.to_track_quat('Z','Y'),diff.length))
    frames=[f for f,_ in tiller]
    for obj in (shaft,joint):
        obj.rotation_mode='QUATERNION'
        act,strip=animate.new_action(obj.name,animate.LENGTH_EDIT)
        bag=animate.slot(act,strip,obj,True)
        animate.transform_keys(bag,'',frames,[(base,q) for base,q,_ in rows])
        if obj==shaft:
            animate.add_curve(bag,'scale',2,frames,[length for _,_,length in rows])
        for flag in ('hide_render','hide_viewport'):
            animate.add_curve(bag,flag,0,frames,[pin is None for _,pin in tiller],True)


def key(o, t, pos=None, size=None, angle=None):
    f = 1+round(FPS*t)
    if pos is not None:
        o.location = pos
        o.keyframe_insert(data_path='location', frame=f)
    if size is not None:
        o.scale = size
        o.keyframe_insert(data_path='scale', frame=f)
    if angle is not None:
        o.rotation_euler.y = radians(angle)
        o.keyframe_insert(data_path='rotation_euler', frame=f)


def pond():
    for tone in ('91e3cf','a3ead2','82d1c9'):
        shader = next(n for n in paint(tone).node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        shader.inputs['Emission Color'].default_value = color(tone)
        shader.inputs['Emission Strength'].default_value = 1.26
    for i in range(73):
        x = (i*3.17 % 15)-7.5
        y = -5+(i*5.31 % 27)
        if -1.7 < y < 2 and abs(x)<5:
            continue
        size = (.11+.32*(.5+.5*sin(i)), .06+.09*(.5+.5*cos(i)), .009)
        obj = egg('Gợn nước', (x,y,-.26), size, ('91e3cf','a3ead2','82d1c9')[i%3])
        for j in range(9):
            key(obj, j*4, (x-.48*cos(j*pi+i),y,-.26))
    for i,(x,y) in enumerate([(-5.43,-2.6),(-4.73,-3.26),(5.62,4.2),(-5.49,6.8),
                              (4.93,4.9),(5.53,-4.2),(-6.1,7.4),(-4.92,6.1)]):
        egg('Lá súng',(x,y,-.23),(.58,.47,.071), '589942' if i%2 else '80bb4a')
        if i in (0,2,6,5):
            for petal in range(7):
                a = 2*pi*petal/7
                egg('Cánh sen',(x+.13*cos(a),y+.13*sin(a),-.035),
                    (.09,.075,.216), 'ff89a1' if petal%2 else 'ffc2b1', 42*cos(a))
            egg('Nhụy',(x,y,.014),(.11,.11,.15), SUN)
    # A nosy little duck, always safely off to the side of the hull.
    for name, delta, size, col in [
            ('Vịt', (0,0,0), (.39,.25,.255), 'ffb31e'),
            ('Má', (-.19,0,.29), (.255,.227,.251), 'ffcb34'),
            ('Cánh', (.06,-.20,.03), (.24,.08,.124), 'ffdf60'),
            ('Mỏ', (-.412,-.05,.247), (.15,.15,.069), 'fc6925'),
            ('Mắt', (-.31,-.183,.355), (.043,.041,.057), INK),
            ('Đốm', (-.322,-.222,.375), (.014,.01,.014), 'ffffff')]:
        obj = egg(name, (0,0,0), size, col)
        for i in range(65):
            x = 3.46 - 1.06*sin(i*pi/17)
            key(obj, i*.5, (x+delta[0], -2.97+delta[1], -.092+.04*cos(i*2.4)+delta[2]))


def splash(start, x, y, z, scale=1, h=FOAM, steam=False):
    for i in range(8):
        a = i*2.4
        width = (.045+.041*(i % 3))*scale
        o = egg('Hơi máy' if steam else 'Giọt', (x,y,z), (.001,)*3, h)
        t0 = start+.025*i
        duration = .45+.035*(i%4)
        for j in range(7):
            f = j/6
            moment = t0+f*duration
            r = width*(sin(f*pi)**.5 if j not in (0,6) else .0001)
            if steam:
                up = 1.34*f
                r *= 1.78
            else:
                up = (3.2+.8*cos(i))*f*(1-f)-.2*f
            key(o, moment, (x+cos(a)*f*scale, y+sin(a)*f*scale*.4, z+scale*up),
                (r,r,r*(1 if steam else 1.75)), cos(a)*40*(f-.5))


def effects():
    for t in (1.44, 2.09, 2.74, 4.84, 15.97, 20.22):
        splash(t, -5.08, -1.03, .28, .78)
    for t in (8.02, 8.87, 10.42):
        splash(t, -4.52, -.85, .41, .72)
    for t in (3.56, 5.99, 22.74):
        splash(t, -1.31, -1.18, .35, .76)
    splash(4.85, .2, -.85, 2.0, .83, 'ba7c2c')
    for t in (5.61, 6.2, 6.57, 6.91, 7.25):
        splash(t, 4.6, .12, 1.52, .82, 'f0f1d8', True)
    splash(7.52, 4.49, 0, 1.35, .96, '575465', True)
    splash(10.51, 4.63, 0, 1.33, 1., '95dcee', True)
    splash(6.91, .16, 1.08, .13, .71)
    splash(15.29, 3.91, 1.01, .16, .76)
    splash(23.99, .21, -1.38, .13, 1.58)
    splash(24.14, .18, -1.42, .22, 1.19)
    splash(25.11, .27, -1.24, .19, .69)
    for i in range(7):
        o = egg('Dăm gỗ', (0,0,0), (.001,)*3, 'b56029')
        for j in range(7):
            u = j/6
            key(o, 6.61+.6*u, (-4.23-.17*i*u,-1.2,2.54+(.56+.21*i)*4*u*(1-u)-1.83*u),
                (.045,.04,.19) if 0 < j < 6 else (.001,)*3, 50*i+u*315)


def camera(scene):
    c = scene.camera
    c.animation_data_clear()
    c.data.animation_data_clear()
    # All three are readable in the master, with punch-ins on the rescue,
    # restart, leg grab and the five expressions. Camera keys at the cut
    # straddle adjacent frames to prevent blending unrelated takes.
    for t, x, z, width in [
            (0,0,1.93,12.9), (4.5,0,1.96,12.7), (8.53,0,1.98,12.83),
            (8.55,3.04,2.12,9.28), (10.93,3.04,2.16,9.21),
            (10.95,0,1.96,12.68), (14.48,0,1.96,12.45),
            (14.50,2.28,1.74,9.48), (15.36,2.45,1.52,9.38),
            (15.40,3.71,1.28,6.77), (16.73,3.77,1.30,6.47),
            (16.75,2.60,1.89,9.18), (18.98,2.98,1.95,9.10),
            (19,0,1.97,12.52), (23.48,0,2.0,12.52),
            (23.5,0,1.91,12.63), (25.73,0,1.81,12.45),
            (25.75,.16,2.1,10.73), (30.73,.16,2.14,10.12),
            (30.75,0,1.94,12.69), (32,0,1.93,12.9)]:
        c.location = (x,-20,z+3.527)
        c.rotation_euler = (radians(80),0,0)
        c.data.ortho_scale = width
        c.keyframe_insert(data_path='location', frame=1+round(t*FPS))
        c.data.keyframe_insert(data_path='ortho_scale', frame=1+round(t*FPS))


balls = {}

def set_stage(scene,tiller):

    stage = bpy.data.collections.new('04   Sông nước • cảnh diễn')
    scene.collection.children.link(stage)
    balls.clear()
    river()
    boat()
    fittings(tiller)
    pond()
    effects()
    camera(scene)
    scene.name = 'Một chuyến nhớ đời • 49 Action'
    scene.render.resolution_x = 1440
    scene.render.resolution_y = 720
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.compression = 10
    scene.render.engine = 'BLENDER_EEVEE'
    scene.eevee.taa_render_samples = 8
    scene.eevee.use_raytracing = False
    scene.eevee.shadow_ray_count = 3
    scene.eevee.shadow_step_count = 4
    bpy.data.lights['Hắt sáng'].use_shadow = False
    bpy.data.lights['Viền tóc'].use_shadow = False
    scene.render.use_persistent_data = True
    scene.frame_set(1)
