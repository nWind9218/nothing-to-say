"""Six single-draw-call riverside landmarks. Blender Z up, front faces -Y."""
import bpy
from math import sin, cos, pi
from mathutils import Vector


def pigments():
    mat = bpy.data.materials.new('Sơn ghe')
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bs = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    bs.inputs['Roughness'].default_value = .84
    attr = nodes.new('ShaderNodeVertexColor')
    attr.layer_name = 'Mau'
    attr.location = (-450, 300)
    mat.node_tree.links.new(attr.outputs['Color'], bs.inputs['Base Color'])
    return mat


def landmark(index, material):
    vertices, faces, paint = [], [], []
    wood, cane, gold, milk = '784630', 'd59852', 'ffbd32', 'fff2bc'
    red, blue, jade, ink = 'eb4d30', '197882', '4cb997', '363746'

    def solid(points, loops, color):
        start = len(vertices)
        vertices.extend(points)
        for loop in loops:
            faces.append([start + i for i in loop])
            paint.append(color)

    def rings(rows, c, n=8):
        pts = [tuple(center + (u*cos(i*2*pi/n)+v*sin(i*2*pi/n))*r)
               for center, u, v, r in rows for i in range(n)]
        loops = [list(reversed(range(n))), list(range(len(pts)-n, len(pts)))]
        for row in range(len(rows)-1):
            for i in range(n):
                a, b = row*n+i, row*n+(i+1) % n
                loops.append([a, b, b+n, a+n])
        solid(pts, loops, c)

    def beam(a, b, r, c):
        t = (Vector(b) - Vector(a)).normalized()
        u = t.orthogonal().normalized()
        v = t.cross(u)
        rings([(Vector(p), u, v, r) for p in (a, b)], c, 6)

    def pot(x, y, z, profile, c, n=10):
        rings([(Vector((x, y, z+h)), Vector((1, 0, 0)), Vector((0, 1, 0)), r)
               for h, r in profile], c, n)

    def box(x, y, z, w, d, h, c, slope=0):
        points = [(x+u*w/2, y+v*d/2, z+t*h/2+v*slope/2)
                  for t in (-1, 1) for u, v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        solid(points, [[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]], c)

    def roof(z, w, d, h, c, stripe):
        for s in (-1, 1):
            box(0,s*d/4,z+h/2,w,d/2,.16,c,-s*h)
            box(0,s*d/2,z-.04,w+.08,.16,.22,stripe)
            for i in range(13):
                x = w*(i/12-.5)
                beam((x,0,z+h+.08),(x,s*d/2,z+.08),.045,stripe)
        beam((-w*.52,0,z+h+.1),(w*.52,0,z+h+.1),.13,stripe)

    def deck(w,d,h,top):
        box(0,0,h,w,d,.24,cane)
        for s in (-1,1):
            box(0,s*(d/2-.2),h-.12,w,.22,.32,wood)
            for t in (-1,1):
                x,y = s*(w/2-.4),t*(d/2-.4)
                beam((x,y,-.7),(x,y,top+.08),.15,wood)
                beam((x,y,top-.9),(x*.56,y,top),.09,cane)
                box(x,y,h+.3,.34,.34,.22,gold)

    def lantern(x,y,z,c):
        beam((x,y,z),(x,y,z-.44),.025,wood)
        pot(x,y,z,[(-1.1,.16),(-.94,.32),(-.6,.32),(-.42,.16)],c)
        for dz in (-1.16,-.44):
            pot(x,y,z+dz,[(0,.17),(.085,.18)],gold)
        beam((x,y,z-1.16),(x,y,z-1.42),.045,red)

    if index == 1:  # Nhà canh cửa sông
        deck(3.8,3.8,3.45,6.35)
        roof(6.35,5,4.8,1.5,red,gold)
        for s in (-1,1):
            beam((-1.5,s*1.5,0),(1.5,s*1.5,3.35),.12,cane)
            beam((1.5,s*1.5,0),(-1.5,s*1.5,3.35),.12,cane)
            box(0,s*1.55,4.1,3,.16,1,blue)
            box(0,s*1.55,4.65,3.2,.24,.14,milk)
            box(1.55*s,0,4.1,.16,3,1,jade)
        for i in range(10):
            box(-2,-.05*i,i*.345,.82,.22,.12,cane)
        beam((0,0,7.7),(0,0,10),.055,wood)
        for i in range(5):
            box(.23+.45*i,0,9.43-.12*i,.46,.08,1.03-.18*i,red if i%2==0 else milk)
    elif index == 2:  # Sạp trái cây
        deck(7.2,4,.36,3.55)
        roof(3.6,8.3,5.6,1.45,blue,jade)
        for i in range(11):
            x = (i-5)*.72
            c = red if i%2==0 else milk
            box(x,-2.58,3.03,.72,1.95,.1,c,.98)
            box(x,-3.5,2.4,.7,.12,.32,c)
        for i in range(6):
            x = (i-2.5)*.97
            box(x,-1.7,.85,.94,1,.79,wood)
            box(x,-1.7,1.2,.97,1.06,.2,cane)
            for j in range(5):
                pot(x+.42*(j%2-.5) if j<4 else x,-1.92+.42*(j//2) if j<4 else -1.71,
                    1.3 if j<4 else 1.6,[(0,.12),(.2,.25),(.44,.13)],(gold,jade,red)[i%3],7)
    elif index == 3:  # Lò gốm
        for x,y,k in [(-1.65,0,1),(1.82,.28,.77)]:
            pot(x,y,-.35,[(0,1.72*k),(2.6*k,1.72*k),(4.8*k,.7*k),(6*k,.6*k)],'c85a37',16)
            for h,r in [(1,1.76),(2.2,1.76),(5.9,.69)]:
                pot(x,y,h*k-.3,[(0,r*k),(.14,r*k)],'ffad65',16)
            box(x,y-1.59*k,.67*k,1.42*k,.43,1.68*k,wood)
            box(x,y-1.82*k,.6*k,1.04*k,.15,1.25*k,ink)
        for i in range(8):
            x = (i-3.5)*1.03
            pot(x,-2.64,-.25,[(0,.28),(.68,.46),(1,.36),(1.12,.23),(1.2,.28)],blue if i%3==0 else 'ab6037')
            pot(x,-2.64,.92,[(0,.3),(.08,.3)],milk)
    elif index == 4:  # Kho lúa
        deck(7,4.6,1.45,4.82)
        box(0,.5,3.1,6.1,3,3.1,'d68136')
        for i in range(15):
            box((i-7)*.44,-1.05,3.2,.06,.12,3.2,gold)
        box(0,-1.12,2.8,2.27,.16,2.55,ink)
        roof(4.85,8.6,6,2.05,blue,milk)
        for i in range(7):
            x = (i-3)*1.08
            pot(x,-2.25,1.55,[(0,.43),(.64,.49),(.9,.18),(1,.29)],milk if i%2 else gold)
            pot(x,-2.25,2.16,[(0,.5),(.1,.46)],red)
    elif index == 5:  # Guồng gió nhà chài
        deck(5,4,1.1,3.7)
        roof(3.72,6.3,5,1.15,'c56939',cane)
        beam((0,0,1),(0,0,7.32),.22,wood)
        beam((0,.33,7.2),(0,-.82,7.2),.21,gold)
        for i in range(8):
            t=i*pi/4
            beam((0,-.78,7.2),(2.62*cos(t),-.78,7.2+2.62*sin(t)),.055,wood)
            beam((1.31*cos(t),-.8,7.2+1.31*sin(t)),(2.44*cos(t),-.8,7.2+2.44*sin(t)),.31,milk if i%2 else jade)
        for i in range(9):
            x=(i-4)*.46
            beam((x,-1.59,3.7),(x,-1.59,2.68),.024,wood)
            pot(x,-1.59,1.84,[(0,.025),(.38,.18),(.72,.08),(.92,.16)],'8fc4c5',6)
    else:  # Thủy đình treo đèn
        deck(7.6,5.6,.82,4.56)
        roof(4.56,8.7,6.85,1.86,red,gold)
        box(0,0,6.26,3.85,2.55,1.4,blue)
        roof(6.96,5.4,4,1.52,red,gold)
        for s in (-1,1):
            for x in (-2.8,-1.4,0,1.4,2.8):
                lantern(x,3.25*s,4.6,red if x in (-2.8,0,2.8) else gold)
            box(s*3.3,0,1.36,.22,4.7,1,red)
            box(s*3.3,0,1.94,.26,4.7,.12,gold)
        for i in range(3):
            box(0,-3.3+i*.3,.05+.26*i,3,.64,.26,cane)

    mesh = bpy.data.meshes.new('wharf'+str(index))
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(material)
    colors = mesh.color_attributes.new(name='Mau', type='BYTE_COLOR', domain='CORNER')
    for face,c in zip(mesh.polygons,paint):
        rgba = tuple(int(c[i:i+2],16)/255 for i in (0,2,4))+(1.0,)
        for j in face.loop_indices:
            colors.data[j].color_srgb = rgba
    mesh.update()
    return mesh


def make_pack(scene):
    mat = pigments()
    models = [landmark(i,mat) for i in range(1,7)]
    for m in models:
        obj = bpy.data.objects.new(m.name, m)
        scene.collection.objects.link(obj)
        obj.select_set(True)
    return models
