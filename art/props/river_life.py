"""Đàn vịt, trâu và cây trên sông. Chạy py art/props/river_life.py [duck ...].

Đơn vị mét. Gốc ở mặt nước, trục Y lên, mặt hướng -Z. Hai cánh hoặc
hai tai dùng chung hình học và có tâm xoay ở điểm nối vào thân hay đầu.
"""
from math import cos, sin, tau, pi, hypot
import argparse
import json
import struct

from riverside import Model, OUT, add, sub, mul, unit, cross, CREAM, GOLD, RED

WHITE, VANILLA, ORANGE, PEACH = 'FFF9E8', 'FFE2A1', 'FF9921', 'F98C69'
INK, SHADOW = '211D33', 'A33134'


def oval(m, center, size, color, n=10, steps=5, tilt=0, turn=0, roll=0):
    """Ellipsoid with true poles, no coincident triangles at the ends."""
    def point(x, y, z):
        x, y, z = x*size[0], y*size[1], z*size[2]
        y, z = y*cos(tilt)-z*sin(tilt), y*sin(tilt)+z*cos(tilt)
        x, y = x*cos(roll)-y*sin(roll), x*sin(roll)+y*cos(roll)
        return add(center, (x*cos(turn)+z*sin(turn), y, z*cos(turn)-x*sin(turn)))

    bottom, top = point(0, -1, 0), point(0, 1, 0)
    rings = []
    for i in range(1, steps):
        a = pi*i/steps
        rings.append([point(sin(a)*cos(tau*j/n), -cos(a), -sin(a)*sin(tau*j/n)) for j in range(n)])
    for i in range(n):
        j = (i+1) % n
        m.face([bottom, rings[0][j], rings[0][i]], color)
        m.face([top, rings[-1][i], rings[-1][j]], color)
    m.loft(rings, color, None, None)


def sweep(m, path, widths, colors, n=7, guide=(0, 0, 1), caps=True):
    """Rings are perpendicular to a bent branch, collar, stem or horn."""
    rings = []
    for i, (p, radius) in enumerate(zip(path, widths)):
        axis = unit(sub(path[min(i+1, len(path)-1)], path[max(i-1, 0)]))
        right = unit(cross(guide, axis))
        up = cross(axis, right)
        guide = up
        r, h = radius if isinstance(radius, tuple) else (radius, radius)
        rings.append([add(p, add(mul(right, r*cos(tau*j/n)), mul(up, h*sin(tau*j/n)))) for j in range(n)])
    if isinstance(colors, str):
        colors = [colors]*(len(rings)-1)
    m.loft(rings, colors, colors[0] if caps else None, colors[-1] if caps else None)


def animal(name, radius, parts):
    """Write three distinct meshes and four articulated nodes in a single GLB."""
    blob, views, accessors = bytearray(), [], []
    meshes, nodes, origins, bindings = [], [], {}, {}
    count, extent = 0, 0

    def add_stream(values, indices=False):
        t, fmt, code, target = ('SCALAR', '<H', 5123, 34963) if indices else ('VEC3', '<3f', 5126, 34962)
        raw = b''.join(struct.pack(fmt, *v) for v in values)
        accessors.append(dict(count=len(values), bufferView=len(views), componentType=code, type=t))
        views.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(raw), target=target))
        blob.extend(raw)
        blob.extend(bytes(-len(blob) % 4))
        return len(accessors)-1

    for key, model, offset, parent in parts:
        origins[key] = add(origins[parent], offset) if parent else offset
        extent = max(extent, max(hypot(x+origins[key][0], z+origins[key][2]) for x, _, z, *_ in model.vertices))
        count += len(model.indices)//3
        if model not in bindings:
            attrs = {}
            for j, label in enumerate(['POSITION', 'NORMAL', 'COLOR_0']):
                rows = [p[3*j:3*j+3] for p in model.vertices]
                attrs[label] = add_stream(rows)
                if not j:
                    accessors[-1].update(min=list(map(min, zip(*rows))), max=list(map(max, zip(*rows))))
            idx = add_stream([(i,) for i in model.indices], True)
            bindings[model] = len(meshes)
            meshes.append(dict(name=key, primitives=[dict(attributes=attrs, indices=idx, material=0)]))
        if parent:
            p = next(n for n in nodes if n['name'] == parent)
            p.setdefault('children', []).append(len(nodes))
        nodes.append(dict(name=key, mesh=bindings[model], translation=offset))

    assert count <= 1500 and len(meshes) == 3, (name, count)
    assert abs(extent-radius) < .001, (name, extent)
    doc = dict(asset=dict(version='2.0', generator='Nothing to Say · river_life.py'),
               scene=0, scenes=[dict(name=name, nodes=[0])], nodes=nodes, meshes=meshes,
               materials=[dict(name='Matte', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.86))],
               accessors=accessors, bufferViews=views, buffers=[dict(byteLength=len(blob))])
    meta = json.dumps(doc, separators=(',', ':')).encode()
    meta += b' '*(-len(meta) % 4)
    binary = struct.pack('<4sIIII', b'glTF', 2, 28+len(meta)+len(blob), len(meta), 0x4E4F534A)
    OUT.mkdir(exist_ok=True)
    (OUT/(name+'.glb')).write_bytes(binary + meta + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
    print(f'{name}  {count} tris instanced, {len(meshes)} meshes, radius {extent:.5f} m')


def duck():
    body, head, wing = Model(), Model(), Model()
    oval(body, (0,.028,.018), (.084,.065,.111), WHITE, 12, 6)
    oval(body, (0,.054,.112), (.037,.024,.042), VANILLA, 8, 4, tilt=-.45)
    oval(body, (0,.066,.107), (.028,.018,.041), WHITE, 8, 4, tilt=-.6)
    # Folded flight feathers. Each wing's local origin lies on the shoulder.
    oval(wing, (0,-.008,.023), (.023,.037,.071), VANILLA, 10, 5, tilt=-.08)
    oval(wing, (0,.002,.014), (.025,.032,.064), WHITE, 10, 5)
    for z in (.045,.061):
        oval(wing, (0,.006,z), (.022,.022,.032), WHITE, 7, 3, tilt=-.22)
    # A loose red neckerchief separates the white head from the wing at distance.
    oval(body, (0,.08,-.04), (.063,.018,.059), RED, 12, 4)
    oval(body, (.049,.081,-.019), (.017,.016,.019), SHADOW, 7, 3)
    oval(body, (.061,.086,.006), (.011,.013,.03), RED, 6, 3, tilt=-.29, turn=.27)
    oval(head, (0,.047,0), (.068,.066,.064), WHITE, 14, 8)
    oval(head, (0,.106,.002), (.012,.014,.025), GOLD, 7, 4, tilt=-.58)
    oval(head, (.013,.105,.011), (.011,.011,.021), 'FFCF45', 6, 3, tilt=-.32, turn=.5)
    # Two lips and a narrow dark seam under the bill.
    oval(head, (0,.024,-.064), (.033,.010,.029), 'F87324', 10, 4)
    oval(head, (0,.030,-.065), (.035,.006,.031), '98392B', 10, 4)
    oval(head, (0,.036,-.063), (.037,.012,.034), ORANGE, 12, 4)
    for s in (-1,1):
        oval(head, (s*.040,.060,-.049), (.011,.015,.008), INK, 8, 4, turn=-s*.66)
        oval(head, (s*.042-.002,.065,-.056), (.0038,.004,.0035), WHITE, 5, 3)
        oval(head, (s*.053,.040,-.037), (.010,.005,.003), PEACH, 7, 3, turn=-s*.95)
        oval(head, (s*.011,.047,-.074), (.0025,.0018,.0034), 'A84226', 5, 3)
    animal('duck', .15, [('body',body,(0,0,0),None), ('head',head,(0,.080,-.053),'body'),
                         ('wingL',wing,(-.070,.045,-.005),'body'), ('wingR',wing,(.070,.045,-.005),'body')])


def buffalo():
    body, head, ear = Model(), Model(), Model()
    coat, brow, muzzle, tusk = '514C63', '393649', 'BD8582', 'F2D495'
    oval(body, (0,-.105,.18), (.79,.68,1.22), coat, 16, 6)
    oval(body, (0,.265,-.11), (.69,.425,.62), '58546A', 8, 4)
    oval(ear, (0,-.045,0), (.221,.123,.066), coat, 9, 4)
    oval(ear, (0,-.058,-.034), (.165,.076,.044), 'CF8380', 8, 3)
    # The head turns at the nape. Low lids, broad wet nose and curved ivory horns.
    oval(head, (0,.114,-.067), (.602,.563,.48), coat, 14, 6)
    oval(head, (0,-.136,-.443), (.443,.242,.25), muzzle, 12, 6)
    oval(head, (0,-.234,-.399), (.353,.196,.230), '955F69', 8, 4)
    for s in (-1,1):
        sweep(head, [(s*.38,.388,.008),(s*.652,.483,.034),(s*.891,.646,.108),
                     (s*1.009,.878,.164),(s*.963,1.044,.183)],
              [.168,.128,.098,.058,.009],['A87C52',tusk,'F6DFA7',CREAM],7)
        oval(head, (s*.192,-.073,-.653), (.076,.043,.029), '4E3546', 8, 3, turn=-s*.31, roll=s*.18)
        oval(head, (s*.237,.203,-.495), (.124,.104,.059), 'FFF3D4', 10, 4, turn=-s*.35)
        oval(head, (s*.232,.193,-.54), (.046,.061,.031), INK, 8, 4, turn=-s*.35)
        oval(head, (s*.228-.010,.203,-.571), (.013,.014,.008), WHITE, 5, 3)
        oval(head, (s*.239,.269,-.509), (.155,.063,.075), brow, 9, 4, turn=-s*.35, roll=s*.079)
        oval(head, (s*.376,.075,-.426), (.085,.036,.023), 'BF7773', 7, 3, turn=-s*.68)
    # A bent grass stalk tucked to one side of the mouth.
    sweep(head, [(.24,-.272,-.568),(.433,-.226,-.626),(.55,-.15,-.615)],
          [.014,.013,.009], '91BD48', 5)
    oval(head, (.57,-.159,-.615), (.116,.033,.044), 'ABCD54', 7, 3, roll=.24)
    # A lotus leaf with a folded edge, perched between the horns.
    oval(head, (-.06,.661,-.09), (.28,.044,.185), '64A847', 9, 4, roll=.12)
    for s in (-1,1):
        oval(head, (-.09+s*.059,.735,-.099), (.049,.115,.053), 'FF91A7', 6, 3, roll=-s*.65)
    oval(head, (-.095,.765,-.119), (.059,.11,.048), 'FFCFB7', 6, 3)
    animal('buffalo', 1.4, [('body',body,(0,0,0),None), ('head',head,(0,.38,-.59),'body'),
                            ('earL',ear,(-.654,.173,.006),'head'), ('earR',ear,(.654,.173,.006),'head')])


def leaf(m, base, angle, length, width, arc, colors, folds, curl=.0):
    """Folded leaf, with a raised vein, two sunlit planes and a shaded underside."""
    def along(t, y):
        a = angle + t*curl
        return add(base, (cos(a)*length*t, y, sin(a)*length*t))

    rings = []
    for t, elevation, left, right in folds:
        p = along(t, elevation)
        across = (-sin(angle+t*curl)*width, 0, cos(angle+t*curl)*width)
        rings.append([add(p, mul(across, -left)), add(p, (0,width*.26,0)), add(p, mul(across, right))])
    tip = along(1, arc)
    for i in range(3):
        k = (i+1) % 3
        m.face([base,rings[0][k],rings[0][i]], colors[i])
        m.face([rings[-1][i],rings[-1][k],tip], colors[i])
    m.loft(rings, colors, None, None)


def palm():
    m = Model()
    stem = [(0,-.16,0),(.07,.48,0),(.16,.56,0),(.34,1.45,.03),(.38,1.54,.03),
            (.49,2.46,.06),(.50,2.56,.06),(.48,3.44,.10),(.45,3.58,.10)]
    sweep(m, stem, [.32,.224,.24,.183,.197,.15,.172,.166,.225],
          ['87573D','E0A253','B57342','F6BC63','B57342','F4BC64','B57342','7C9437'], 6)
    for i in range(9):
        length = (2.26,1.68,2.11)[i%3]
        height = (-.76,.18,-.42)[i%3]
        color = [('90C544','5EA645','267451'),('B6D744','87BD39','34844E'),('50B454','348C4C','196654')][i%3]
        leaf(m, stem[-1], i*2.4, length, .385, height, color,
             [(.21,.34,.61,.72),(.466,.49,1,.94),(.54,.46,.39,.96),(.698,.34+height*.26,.9,.76)], .10)
    for i in range(3):
        a = 2.09*i
        oval(m, (.45+.223*cos(a),3.464+.04*i,.1+.223*sin(a)), (.178,.221,.17),
             ['9E7625','BDC838','D49C29'][i], 5, 3, roll=.2)
    m.save('palm')


def banana():
    m = Model()
    stem = [(0,-.14,0),(.01,.32,0),(.06,.98,.061),(.045,1.378,.087),(.03,1.71,.1)]
    sweep(m, stem, [.238,.197,.149,.125,.086], ['A57432','828A31','8EAD38','BAD455'], 6)
    for i in range(8):
        t = i/7
        w = .31-.09*t
        h = .26+1.28*t
        shades = [('60B23D','9ACD41','2A7F46'),('32884E','52A93D','196049'),('A8D636','7FC035','398948')]
        leaf(m, (.041,1.18+.071*i,.078), .36+2.4*i, 1.56-.89*t*t, w, -.48+1.99*t, shades[i%3],
             [(.194,h*.42,.4,.46),(.419,h*.89,1,1),(.495,h*.95,.6,.89),
              (.583,h,.98,.97),(.858,h*.84-.12+.29*t,.72,.8)], .126*(-1)**i)
    # Flower and bananas hang underneath the canopy, towards the river.
    sweep(m, [(.06,1.44,.06),(.073,1.51,-.362),(.072,1.16,-.443),(.073,.834,-.446)],
          [.031,.03,.033,.016], '6A953D', 4, guide=(1,0,0))
    for s in (-1,1):
        for i in range(2):
            oval(m, (.071+s*.078,1.207+.104*i,-.502), (.075,.084,.119),
                 'FFD23F' if i==0 else 'D9DF30', 5, 2, tilt=.43, turn=-s*.45)
    oval(m, (.073,.85,-.446), (.078,.169,.08), 'BD3A66', 6, 3)
    m.save('banana')


def reed():
    m = Model()
    for i in range(3):
        a = i*2.188+.38
        root = (.21*cos(a),-.10,.164*sin(a))
        y = [.92,.71,.53][i]
        end = (.32*cos(a),y,.29*sin(a))
        sweep(m, [root,end,add(end,(0,.039,0)),add(end,(0,.23,0)),add(end,(0,.26,0))],
              [.019,.014,.04,.039,.009], ['819E39','804D31','B56332','F3B954'], 5)
        for j in range(4):
            t = (4*i+j)/11
            shade = [('90B644','BDD450','557B32'),('439850','7FC646','267747')][j%2]
            h = .46+.44*(1-t)
            leaf(m, root, a+j*1.64, [.26,.41,.32,.51][j], .062, h, shade,
                 [(.12,.51*h,1,.9),(.52,.95*h,.78,.79)], .16)
    m.save('reed')


def hyacinth():
    m = Model()
    for i in range(8):
        a = 2.4*i
        size = .24+.15*(i%3)/2
        h = .041+.11*(i%2)
        top = (.382*size*cos(a),.055,.382*size*sin(a))
        oval(m, (top[0],.006,top[2]), (.062,.053,.070), '74AC43', 6, 3)
        shade = [('469D53','63BD53','27764C'),('81C946','B1D839','438E47')][i%2]
        leaf(m, (0,.012,0), a, size, .111, h+.06, shade,
             [(.35,h*.75,.46,.52),(.63,h*.84,.98,.94),(.86,h,1,1),(.97,h+.024,.62,.72)], .08)
    for s in (-1,1):
        stem = (.056*s,.26+.046*s,.03*s)
        sweep(m, [(0,.017,0),stem], [.017,.012], '4E974F', 5)
        for j in range(3):
            a = .35+2.19*j
            c = add(stem,(.038*cos(a),j*.044,.036*sin(a)))
            for i in range(5):
                t = i*tau/5
                oval(m, add(c,(.035*cos(t),.013,.035*sin(t))), (.021,.017,.041),
                     ['9260DD','CF8DF6','BB84F8','EAB2F8','AE78E4'][i], 5, 2, tilt=.47, turn=-t-pi/2)
            oval(m, add(c,(0,.021,0)), (.017,.013,.017), GOLD, 5, 2)
    m.save('hyacinth')


BUILD = {'duck': duck, 'buffalo': buffalo, 'palm': palm, 'banana': banana,
         'reed': reed, 'hyacinth': hyacinth}

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('models', nargs='*')
    for item in parser.parse_args().models or BUILD:
        BUILD[item]()
