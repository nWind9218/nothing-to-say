"""Dựng các đạo cụ bờ sông, dùng Python 3 thuần.

Chạy py art/props/riverside.py để tạo lại tất cả, hoặc thêm tên như rock log.
Mặt nước y=0. Mặt trước hướng -Z. Kích thước theo mét.
"""

import argparse
import json
import math
from pathlib import Path
import struct

from math import cos, sin, pi, tau, sqrt

OUT = Path(__file__).resolve().parent / 'glb'
HONEY, TEAK, CUT, DARK = 'D98943', '9C4F2D', 'FFCE7B', '533439'
INK, TEAL, CREAM, RED, GOLD = '20394C', '279F98', 'FFF0C3', 'E9553E', 'FFC246'
MINT, DEEP = '72D2B4', '166A70'
LEAF, GREEN, LIME = '3A8955', '75B747', 'B8D752'


def add(a, b):
    return tuple(x + y for x, y in zip(a, b))


def sub(a, b):
    return tuple(x - y for x, y in zip(a, b))


def mul(a, k):
    return tuple(x * k for x in a)


def cross(a, b):
    x, y, z = a
    u, v, w = b
    return (y*w-z*v, z*u-x*w, x*v-y*u)


def unit(v):
    return mul(v, 1 / math.hypot(*v))


def linear(hex_rgb):
    def channel(start):
        v = int(hex_rgb[start:start+2], 16) / 255
        return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(channel(i) for i in (0, 2, 4))


class Model:
    """Một primitive COLOR_0 RGB tuyến tính. Tách cạnh để giữ mặt phẳng sắc nét."""

    def __init__(self):
        self.vertices = {}
        self.indices = []

    def face(self, points, color):
        a = points[0]
        for b, c in zip(points[1:], points[2:]):
            n = unit(cross(sub(b, a), sub(c, a)))
            rgb = linear(color)
            for p in (a, b, c):
                key = tuple(round(v, 7) for v in (*p, *n, *rgb))
                self.indices.append(self.vertices.setdefault(key, len(self.vertices)))

    def loft(self, rings, colors, bottom, top):
        """Mỗi vòng đi ngược kim đồng hồ khi nhìn từ vòng cuối về vòng đầu."""
        if bottom:
            self.face(rings[0][::-1], bottom)
        for j, (r, s) in enumerate(zip(rings, rings[1:])):
            band = colors[j] if isinstance(colors, list) else colors
            for i in range(len(r)):
                k = (i + 1) % len(r)
                color = band[i % len(band)] if isinstance(band, tuple) else band
                self.face([r[i], r[k], s[k], s[i]], color)
        if top:
            self.face(rings[-1], top)

    def save(self, name):
        tris = len(self.indices) // 3
        assert 0 < tris <= 1500, (name, tris)
        columns = list(zip(*self.vertices))
        low, high = [min(v) for v in columns[:3]], [max(v) for v in columns[:3]]
        assert all(0 <= min(v) and max(v) <= 1 for v in columns[6:])
        assert low[1] <= 0 < high[1]
        if name == 'rock':
            assert abs(max(math.hypot(p[0], p[2]) for p in self.vertices) - 1) < 1e-6
            assert high[1] == .7
        spans = {'log': (5.5, 1.4), 'gate-pier': (1, 1.35), 'station': (6, None)}
        for i, dim in zip((0, 2), spans.get(name, ())):
            if dim:
                assert (low[i], high[i]) == (-dim/2, dim/2), (name, low, high)

        views, accessors, data = [], [], bytearray()

        def stream(raw, count, indices=False):
            views.append(dict(buffer=0, byteOffset=len(data), byteLength=len(raw),
                              target=34963 if indices else 34962))
            accessors.append(dict(bufferView=len(views)-1, count=count,
                                  componentType=5123 if indices else 5126,
                                  type='SCALAR' if indices else 'VEC3'))
            data.extend(raw)
            data.extend(bytes(-len(data) % 4))

        for start in (0, 3, 6):
            block = b''.join(struct.pack('<3f', *key[start:start+3]) for key in self.vertices)
            stream(block, len(self.vertices))
        accessors[0].update(min=low, max=high)
        stream(struct.pack(f'<{len(self.indices)}H', *self.indices), len(self.indices), True)
        primitive = dict(attributes=dict(POSITION=0, NORMAL=1, COLOR_0=2), indices=3, material=0)
        matte = dict(metallicFactor=0, roughnessFactor=.9, baseColorFactor=[1, 1, 1, 1])
        model = dict(asset=dict(version='2.0', generator='Nothing to Say · riverside.py'),
                     scene=0, scenes=[dict(nodes=[0])], nodes=[dict(name=name, mesh=0)],
                     meshes=[dict(name=name, primitives=[primitive])],
                     materials=[dict(name='Matte', pbrMetallicRoughness=matte)],
                     accessors=accessors, bufferViews=views, buffers=[dict(byteLength=len(data))])
        doc = json.dumps(model, separators=(',', ':')).encode()
        doc += b' ' * (-len(doc) % 4)
        result = (struct.pack('<4sIIII', b'glTF', 2, 28+len(doc)+len(data), len(doc), 0x4E4F534A)
                  + doc + struct.pack('<I4s', len(data), b'BIN\0') + data)
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / f'{name}.glb').write_bytes(result)
        print(f'{name}: {tris} tris, {len(self.vertices)} verts, {len(result)} bytes, {low} -> {high}')


def oval(center, rx, rz, n=8, phase=0):
    return [add(center, (rx*cos(phase+i*tau/n), 0, -rz*sin(phase+i*tau/n))) for i in range(n)]


def stone(m, x, z, rx, rz, height):
    # Wet basalt, fractured shoulders and small sunlit moss cushions.
    base = [oval((x, -.18, z), rx*.8, rz*.8, 6), oval((x, .025, z), rx, rz, 6),
            oval((x-.14*rx, height, z), rx*.55, rz*.57, 6, .14)]
    m.loft(base, ['34465C', ('60778A', '6E8792', '52677D')], '34465C', '879B9E')


def rock(m):
    # The waterline is the collision silhouette. The upper planes lean left.
    shape = [1, .93, .96, .89, .95, 1, .93, .94, .88, .97, .91, .96]
    heights = [0, -.03, .01, .04, 0, -.03, -.05, -.02, .05, -.015, -.04, -.01]
    rings = []
    for y, radius, x, z, phase, relief in [
        (-.23, .87, 0, 0, .04, 0), (.04, 1, 0, 0, 0, .35),
        (.16, .965, -.01, .01, .04, .86), (.46, .77, -.057, .06, .16, 1.53),
        (.635, .495, -.128, .082, .02, 1)]:
        ring = []
        for i, r in enumerate(shape):
            a = i*tau/len(shape)+phase
            ring.append((x+radius*r*cos(a), y+heights[i]*relief, z-radius*r*sin(a)))
        rings.append(ring)
    m.loft(rings, ['344760', ('40536C','485C74','425672'),
                   ('617991','5A728B','586E87','6D8394','62788B','50667C'),
                   ('8199A4','8FA3A9','8096A4','718B9B','86A0A3',
                    '729283','659253','78A655','7F9BA0','839CA6','67869B','738D9D')],
           '344760', None)
    for i, a in enumerate(rings[-1]):
        m.face([a, rings[-1][(i+1)%len(shape)], (-.16, .686, .08)],
               ('9AAFA7','819C80','7AA14B','87B057','80AE52','77A447',
                '80AB51','86AB4D','849F86','9BAFB0','98AEB5','A7B8AE')[i])
    for x, z, rx, rz, h in [(-.24, .13, .235, .159, .7), (-.075, .276, .148, .105, .68),
                             (-.435, .13, .112, .12, .666)]:
        m.loft([oval((x, .555, z), rx, rz, 7), oval((x, h, z), rx*.72, rz*.7, 7)],
               ('79A842','69934A','91B646'), None, 'A1C452')
    stone(m, .57, -.54, .206, .16, .24)
    stone(m, .34, -.765, .138, .117, .146)
    stone(m, -.71, .421, .174, .14, .169)


def hoop(origin, normal, radius, n=8, phase=0):
    axis = unit(normal)
    x = unit(cross(axis, (0, 1, 0) if abs(axis[1]) < .94 else (0, 0, 1)))
    y = cross(axis, x)
    return [add(origin, add(mul(x, radius*cos(a)), mul(y, radius*sin(a))))
            for a in (phase + i*tau/n for i in range(n))]


def rod(m, a, b, r, color, n=8, end=None, cap=None):
    w = sub(b, a)
    m.loft([hoop(a, w, r, n), hoop(b, w, r if end is None else end, n)],
           color, cap or color, cap or color)


def flag(m, x, y, z, scale=1, cloth=RED, sign=1):
    # A folded fly with a contrasting hoist.
    def fold(t, h, depth):
        u = x + sign*scale*t
        w = z + scale*depth
        return [(u, y + (h+v)*scale, w+a*scale) for v, a in
                [(-.41, -.014), (0, -.014), (0, .014), (-.41, .014)]]
    rings = [fold(0, 0, 0), fold(.095, .006, .025), fold(.34, .035, .08),
             fold(.61, -.01, -.015), fold(.88, .055, .05)]
    if sign < 0:
        rings = [r[::-1] for r in rings]
    m.loft(rings, [GOLD, cloth, cloth, cloth], GOLD, cloth)


def branch(m, a, b, radius):
    axis = unit(sub(b, a))
    rod(m, a, b, radius, TEAK, 7, radius*.64, CUT)
    rod(m, b, add(b, mul(axis, .009)), radius*.4, HONEY, 7)
    rod(m, a, add(a, mul(sub(b, a), .30)), radius*1.18, '823E29', 7, radius*.95)


def log(m):
    # Saw cuts, wet bark and a crooked crown with a conspicuous crossing flag.
    bark = ('AF602E','9C4F2D','B16931','81412B','623631','583034',
            '512E32','633638','6E362C','975034','B86D35','CA8042')
    rings = []
    for x, y, r, twist in [(-2.735,.105,.51,0),(-2.61,.105,.604,.04),(-1.5,.055,.654,-.055),
                            (-.62,.055,.70,0),(.78,.115,.656,.115),(1.65,.122,.62,-.03),
                            (2.61,.065,.54,.09),(2.735,.065,.48,0)]:
        rings.append([(x, y+r*cos(i*tau/12+twist), r*sin(i*tau/12+twist)) for i in range(12)])
    m.loft(rings, ['82422B',bark,bark,bark,bark,bark,'86432B'], CUT, CUT)
    for sign, y, r in [(-1,.105,.51),(1,.065,.48)]:
        for j, (k, color) in enumerate([(.9,'BD713D'),(.81,'F7B65D'),(.57,'D18B47'),
                                            (.485,'FFD181'),(.205,HONEY)]):
            x = sign*(2.738+.003*j)
            rod(m, (x-sign*.031,y,.022), (x,y,.022), r*k, color, 10)
    branch(m, (-1.37,.46,-.16), (-1.88,1.045,-.39), .195)
    branch(m, (-1.68,.817,-.31), (-1.61,1.135,-.29), .093)
    branch(m, (1.81,.43,-.04), (2.16,.785,-.32), .16)
    branch(m, (.92,.27,.42), (1.18,.74,.62), .102)
    for x, y, z in [(-.84,.568,-.362),(1.35,.609,-.29)]:
        branch(m, (x,y-.13,z+.12), (x+.03,y+.092,z-.088), .124)
    # Carved bark highlights. These follow the length, not the UV axes.
    for a, b, r in [((-2.31,.397,-.406),(-1.77,.356,-.534),.035),
                    ((-.6,.405,-.601),(.48,.437,-.555),.026),
                    ((-.85,.462,.546),(.22,.486,.559),.03),
                    ((.855,.408,-.56),(1.88,.307,-.538),.026)]:
        rod(m, a, b, r, 'D58D4D', 5, .012)

    x = .07
    rod(m, (x,.54,0), (x,1.85,0), .051, DARK, 7, .042)
    for y, r, col in [(.661,.106,TEAK),(.75,.091,CREAM),(.80,.087,CREAM),
                       (1.293,.066,GOLD),(1.806,.072,GOLD)]:
        rod(m,(x,y,0),(x,y+.046,0),r,col,8)
    flag(m,x,1.785,0,1.13)


def prism_x(m, left, right, yz, color, cap=None):
    m.loft([[(x, y, z) for y, z in yz] for x in (left, right)], color,
           cap or color, cap or color)


def block(m, center, size, color, roll=0, pitch=0, yaw=0):
    w, h, d = mul(size, .5)

    def pos(x, y, z):
        x, y = x*cos(roll)-y*sin(roll), x*sin(roll)+y*cos(roll)
        y, z = y*cos(pitch)-z*sin(pitch), y*sin(pitch)+z*cos(pitch)
        x, z = x*cos(yaw)+z*sin(yaw), z*cos(yaw)-x*sin(yaw)
        return add(center, (x, y, z))

    m.loft([[pos(x, y, z) for x, z in [(-w, d), (w, d), (w, -d), (-w, -d)]]
            for y in (-h, h)], color, color, color)


def gate_pier(m):
    # Both end sections are identical, even at the bevels. Repeat every metre.
    prism_x(m, -.5, .5, [(-.35,-.618),(.93,-.618),(.93,.618),(-.35,.618)], '3E5365')
    for depth in (-1, 1):
        for y, split, paints in [(.094, .08, ('4C687B','526E80')),
                                  (.416,-.235,('7C94A0','6A8296')),
                                  (.734, .253,('829DA7','6D8794'))]:
            for (a, b), color in zip([(-.5, split-.008),(split+.008,.5)], paints):
                z = depth*.637
                # Bevel only the upper and lower lips. Mortar runs to the end of each tile.
                lip = [(-.151,-.012),(-.123,-.033),(.119,-.033),(.15,-.012),
                       (.15,.011),(.117,.032),(-.12,.032),(-.151,.011)]
                prism_x(m, max(-.498, a), min(.498, b), [(y+h,z+t) for h,t in lip], color)
        # Painted safety stripe between the stone courses and the coping.
        for x, color in [(-.25,CREAM),(.25,RED)]:
            block(m, (x,.974,depth*.638), (.498,.159,.069), color)
    prism_x(m, -.5,.5, [(.93,-.621),(1.05,-.621),(1.05,.621),(.93,.621)], '526776')
    prism_x(m, -.5,.5, [(1.05,-.625),(1.085,-.675),(1.19,-.675),(1.25,-.615),
                         (1.25,.615),(1.19,.675),(1.085,.675),(1.05,.625)],
            ('698394','8CA6AF','ADC6BE','A7BDBA','B0C9C5','869DAD','6B8390','536C78'),
            '8BA1AA')
    for x, z, scale in [(-.238,.265,1),(.229,-.31,.72),(-.073,.126,.36)]:
        m.loft([oval((x,1.238,z), .153*scale,.119*scale,6),
                oval((x,1.269,z), .122*scale,.102*scale,6)],
               '739677', None,'8CA971')


def ring(m, center, r, tube, paint, n=12, sides=5):
    # A tyre or life ring, in the XY plane.
    bands = []
    for i in range(n):
        a = i*tau/n
        bands.append([add(center, ((r+tube*cos(b))*cos(a), (r+tube*cos(b))*sin(a),
                                   -tube*sin(b))) for b in (j*tau/sides for j in range(sides))])
    m.loft(bands + bands[:1], paint, None, None)


def station(m):
    # Separate structural beams are continuous at x = +/-3 for modular assembly.
    block(m, (0,.274,0), (6,.19,2.28), DARK)
    for side in (-1, 1):
        block(m, (0,.279,side*1.166), (6,.224,.091), TEAL)
        block(m, (0,.205,side*1.213), (6,.047,.021), CREAM)
    for i in range(12):
        block(m, (-2.75+.5*i,.408,0), (.487,.103,2.45),
              (HONEY,'E49A4E','EFB460','E7A254')[i%4])
    # Two tall green pennants mark a rest stop. Keep the approach unobstructed.
    for side in (-1,1):
        for x, z, h in [(2.664,-1.08,.955),(2.664,1.055,1.31),(1.044,-1.08,.821)]:
            x *= side
            rod(m,(x,-.61,z),(x,h,z),.135,TEAK,8,.129,CUT)
            rod(m,(x,h-.215,z),(x,h-.138,z),.142,CREAM,8)
            rod(m,(x,h-.135,z),(x,h-.05,z),.139,DEEP,8)
        x, z = side*2.664, 1.055
        rod(m,(x,1.30,z),(x,2.885,z),.051,HONEY,7,.04)
        rod(m,(x,2.845,z),(x,2.932,z),.071,GOLD,7,.053)
        flag(m,x,2.815,z,1.42,'24BE73',-side)
        # A tyre on a short tether cushions the boat beside the centre ladder.
        x = side*1.827
        rod(m,(x,.44,-1.184),(x,.393,-1.301),.028,CREAM,5)
        ring(m,(x,.193,-1.302),.197,.063,INK,10,4)
    for y, col in [(.752,DEEP),(1.072,TEAL)]:
        block(m,(0,y,1.047),(5.365,.145,.125),col)
    for x in (-.887,.887):
        block(m,(x,.817,1.035),(.124,.831,.124),TEAK)
    # A cream-banded life ring on the landward rail and an open swim ladder.
    ring(m,(0,.954,.919),.344,.096,[RED,CREAM,RED]*4,12,6)
    for x in (-.357,.357):
        block(m,(x,.129,-1.319),(.073,1.075,.081),TEAL)
        block(m,(x,.626,-1.218),(.083,.086,.282),GOLD)
        block(m,(x,.533,-1.099),(.078,.213,.081),TEAL)
    for y in (-.242,.043,.323):
        block(m,(0,y,-1.325),(.746,.065,.101),CUT)


def gable(m, y, ridge, wide, z, depth, color):
    # Extrude a triangular timber pediment along Z.
    m.loft([[(-wide,y,d),(wide,y,d),(0,ridge,d)] for d in (z,z+depth)],
           color, color, color)


def roof(m):
    rise, span = 1.322, 2.992
    angle = math.atan2(rise, span)
    length = math.hypot(rise, span)
    for s in (-1, 1):
        slope = -s*angle
        mid = (s*span*.5, 4.94-rise*.5, -.456)
        block(m,mid,(length,.139,5.137), RED, slope)
        # Corrugated roof battens. Warm cut ends stand out against the fascia.
        for j in range(6):
            block(m,(mid[0],mid[1]+.086,-2.72+.912*j),
                  (length,.056,.063),'FA8150',slope)
        for z in (-3.039,2.128):
            block(m,(mid[0],mid[1]-.043,z),(length+.033,.185,.088),CREAM,slope)
        block(m,(s*(span-.047),3.526,-.457),(.138,.141,5.163),INK)
    rod(m,(0,4.972,-3.102),(0,4.972,2.194),.135,'B33F30',7,cap=GOLD)


def shutters(m, center, yaw=0):
    # Black recess and sunlit lower sill. Two slatted green shutters swing outward.
    def panel(x, y, z, scale, color):
        offset = (x*cos(yaw)+z*sin(yaw), y, z*cos(yaw)-x*sin(yaw))
        if scale[2] <= .05:
            # Printed slats and mullions on the outward face.
            w, h, d = mul(scale, .5)
            anchor = add(center,offset)
            m.face([add(anchor,(u*cos(yaw)-d*sin(yaw),v,-d*cos(yaw)-u*sin(yaw)))
                    for u,v in [(-w,-h),(-w,h),(w,h),(w,-h)]],color)
        else:
            block(m, add(center,offset),scale,color,yaw=yaw)
    panel(0,0,0,(1.01,1.055,.083),CREAM)
    panel(0,0,-.057,(.90,.934,.072),INK)
    for side in (-1,1):
        panel(side*.577,.01,-.06,(.318,.989,.09),TEAL)
        panel(side*.577,.27,-.111,(.302,.082,.038),MINT)
        panel(side*.577,-.252,-.111,(.302,.082,.038),DEEP)
    panel(0,0,-.103,(.052,.93,.05),CUT)
    panel(0,-.524,-.066,(1.24,.078,.17),HONEY)


def stilt_house(m):
    # Main piles sit under the wall plates. A broad shaded veranda faces the river.
    for x in (-2.24,0,2.24):
        for z in (-2.35,-.48,1.56):
            block(m,(x,.462,z),(.223,1.955,.221), '694039')
    for s in (-1,1):
        block(m,(s*1.10,.702,-2.371),(2.393,.112,.123),TEAK, s*.474)
        block(m,(s*2.252,.70,.58),(.126,.118,2.328),TEAK,pitch=-.48)
    block(m,(0,1.333,-.41),(5.306,.21,4.693),DARK)
    block(m,(0,1.461,-.41),(5.369,.098,4.786),HONEY)
    block(m,(0,1.372,-2.781),(5.341,.126,.061),TEAL)

    # Individually tinted planks keep large walls from reading as a single cube.
    wood = ('ECA24E','E9AF5D','F6B860','F0AF55','E7A050')
    for sign in (-1,1):
        for i in range(16):
            a = -2.4+.3*i
            b = a+.3
            f = [(a,1.51,sign*1.65),(b,1.51,sign*1.65),
                 (b,3.692,sign*1.65),(a,3.692,sign*1.65)]
            m.face(f if sign > 0 else f[::-1],wood[i%len(wood)])
        for i in range(11):
            a = -1.65+.3*i
            b = a+.3
            f = [(2.4*sign,1.51,b),(2.4*sign,1.51,a),(2.4*sign,3.692,a),(2.4*sign,3.692,b)]
            m.face(f if sign > 0 else f[::-1],wood[(i+1)%len(wood)])
        for z in (-1.65,1.65):
            block(m,(sign*2.385,2.625,z),(.114,2.249,.137),TEAK)
        shutters(m,(sign*1.411,2.626,-1.656))
        shutters(m,(sign*2.401,2.626,.225),-sign*pi/2)
    gable(m,3.68,4.936,2.777,-1.657,3.316,'C47638')
    block(m,(0,3.682,-1.701),(4.942,.127,.149),CREAM)
    for i in range(3):
        block(m,(0,3.926+.161*i,-1.677),(1.07-.186*i,.097,.061),DARK)
    block(m,(0,2.415,-1.695),(1.139,1.914,.12),CREAM)
    for sign in (-1,1):
        block(m,(sign*.244,2.384,-1.763),(.473,1.752,.055),DEEP if sign<0 else TEAL)
        block(m,(sign*.239,2.805,-1.80),(.363,.49,.048),INK)
        block(m,(sign*.067,2.289,-1.808),(.06,.111,.058),GOLD)
    for x in (-2.302,2.302):
        block(m,(x,2.628,-2.524),(.121,2.435,.124),TEAK)
        block(m,(x,3.49,-2.526),(.177,.117,.169),GOLD)
    block(m,(0,3.693,-2.54),(5.13,.15,.159),DARK)
    for s in (-1,1):
        block(m,(s*.747,1.979,-2.557),(.096,.96,.11),DEEP)
        for y, paint in [(1.728,TEAL),(2.259,MINT)]:
            block(m,(s*1.53,y,-2.548),(1.666,.105,.121),paint)
        for x in (1.206,1.761):
            block(m,(s*x,1.889,-2.548),(.061,.778,.062),TEAL)
    # Broad steps descend to a dinghy rather than ending in mid-air.
    for x in (-.517,.517):
        block(m,(x,.607,-3.455),(.107,.126,1.982),TEAK,pitch=-.785)
    for i in range(6):
        block(m,(0,1.364-.22*i,-2.897-.22*i),(1.271,.099,.276),HONEY if i%2 else CUT)
    # Paper lanterns frame the porch.
    for x in (-1.928,1.928):
        rod(m,(x,3.259,-2.569),(x,3.644,-2.569),.022,INK,5)
        m.loft([oval((x,y,-2.569), r,r,7) for y,r in
                [(2.958,.086),(3.064,.167),(3.215,.167),(3.332,.086)]],
               ['DD472E','FF6841',RED],GOLD,GOLD)
        block(m,(x,2.894,-2.569),(.044,.188,.04),GOLD)
    roof(m)


def fruit(m, at, size, color):
    # A five-sided mango or melon. Its flatter top catches the sunlight.
    x,y,z = at
    r,h = size
    profile = ([(-1,.48),(-.17,1),(.6,.81),(1,.39)] if r>.17
               else [(-1,.52),(.08,1),(1,.484)])
    m.loft([oval((x,y+v*h,z),r*a,r*a,5,.28) for v,a in profile], color, color, color)


def bananas(m, at, scale):
    for i, color in enumerate(('E49C20',GOLD,'FFDC4F','FFE784')):
        x = (i-1.5)*.079
        m.loft([[(at[0]+scale*(x*w+u), at[1]+scale*y, at[2]+scale*(z+v))
                 for u,v in [(-r,r),(r,r),(r,-r),(-r,-r)]]
                for y,w,z,r in [(-.32,1.7,-.1,.018),(-.238,1.6,-.028,.052),
                                (-.116,1,.03,.041),(0,.4,0,.012)]], color, TEAK, LEAF)


def bow_eye(m, side):
    # Painted eyes, mirrored on the two sides of the raised prow.
    def paint(cx, cy, width, height, shift, color):
        patch = []
        for i in range(10):
            a = i*tau/10
            t = cx + width*cos(a)
            x = side*(.13+.59*t+shift)
            patch.append((x,cy-.32*t+height*sin(a),-3.58+.86*t))
        m.face(patch[::-1] if side > 0 else patch, color)
    paint(.46,.725,.355,.137,.011,CREAM)
    paint(.389,.726,.14,.094,.019,INK)
    paint(.344,.766,.039,.026,.025,CREAM)


def shop_boat(m):
    # These rings describe the sheer at each station, from bow to squared stern.
    half = [(.13,-3.58,.451),(.72,-2.72,.135),(1.04,-1.3,.02),
            (1.11,.8,0),(.965,2.28,.077),(.595,3.39,.264)]
    outline = [(-x,z,rise) for x,z,rise in half] + half[::-1]
    def sheer(width,length,h,k):
        return [(x*width,h+rise*k,z*length) for x,z,rise in outline]
    hull = [sheer(.55,.86,-.403,.3),sheer(.882,.961,-.035,.7),
            sheer(1,1,.115,.75),sheer(1,1,.481,.91),sheer(1,1,.549,.91),
            sheer(1.028,1.006,.614,.91),sheer(.89,.969,.614,.91),sheer(.75,.85,.304,0)]
    m.loft(hull,[INK,DEEP,(RED,TEAL,TEAL,TEAL,TEAL,DEEP,TEAL,TEAL,TEAL,TEAL,RED,RED),
                 CREAM,INK,HONEY,TEAK], INK, '8C4F34')
    for s in (-1,1):
        bow_eye(m,s)
    for z in (-1.85,-.87,.12,1.2,2.25):
        block(m,(0,.437,z),(1.415 if z < -1 else 1.672,.236,.676),HONEY)
    # A striped fabric canopy over the stern, rolled around two slim rails.
    layers = []
    for i in range(7):
        z = .612+.346*i
        arc = [(1.019*cos(a),1.726+.501*sin(a)) for a in (j*pi/7 for j in range(8))]
        layers.append([(x,y,z) for x,y in arc]+[(x,y-.072,z) for x,y in reversed(arc)])
    m.loft(layers,[TEAL,CREAM,TEAL,CREAM,TEAL,CREAM],None,None)
    for side, layer in [(-1,layers[0]),(1,layers[-1])]:
        for i in range(7):
            panel = [layer[i],layer[i+1],layer[-i-2],layer[-i-1]]
            m.face(panel if side>0 else panel[::-1], DEEP)
    for s in (-1,1):
        for z in (.658,2.579):
            block(m,(s*.848,1.192,z),(.062,1.542,.068),TEAK)
        block(m,(s*1.01,1.672,1.653),(.061,.085,2.191),DEEP)
    # Woven produce trays. One kind of fruit to a tray keeps the shapes legible.
    for x, z, col in [(-.384,-.843,'80BA42'),(.384,-.843,'FF8C28'),
                      (-.384,.097,'F05E34'),(.384,.097,'9CC942'),(0,-1.832,'F6B22D')]:
        m.loft([oval((x,.546,z),.281,.219,6),oval((x,.714,z),.391,.36,6),
                oval((x,.766,z),.394,.362,6)],['AC6533',CUT],TEAK,'C97735')
        for dx,dz in [(-.151,-.063),(.156,-.079),(.056,.14)]:
            fruit(m,(x+dx,.845,z+dz),(.157,.151),col)
    # The cây bẹo displays the actual goods for sale high above the river.
    rod(m,(-.809,.412,-1.37),(-1.015,3.683,-1.64),.062,TEAK,7,.036,CUT)
    rod(m,(-1.458,3.474,-1.615),(.582,3.474,-1.615),.044,HONEY,6)
    for x, y in [(-1.336,3.046),(-.472,2.892),(.206,3.008)]:
        rod(m,(x,3.505,-1.614),(x,y,-1.614),.014,DARK,4)
        if x<-.9:
            fruit(m,(x,y-.182,-1.614),(.183,.24),GREEN)
        elif x<0:
            bananas(m,(x,y,-1.614),1.6)
        else:
            fruit(m,(x,y-.213,-1.614),(.236,.222),'FF882C')
    rod(m,(-1,3.388,-1.614),(-1,3.551,-1.614),.073,CREAM,6)
    flag(m,-.934,2.382,-1.527,.643,RED,-1)


def pipe(m):
    # Place the lip at the feature origin. The retaining wall extends inland (+Z).
    block(m,(0,.582,1.694),(2.499,1.958,.771),'516B7A')
    for k in (-1,1):
        block(m,(k*1.059,.538,1.435),(.277,1.911,1.024),'789196')
        block(m,(k*1.059,1.409,1.435),(.332,.212,1.109),'A7BDBA')
    block(m,(0,1.615,1.534),(2.713,.176,1.167),'8BA3A7')
    for i in range(7):
        block(m,((i-3)*.348,1.615,.933),(.208,.15,.057),GOLD if i%2==0 else INK,-.21)
    y = .824
    profile = [(1.38,.704),(1.109,.704),(1.057,.614),(.586,.614),(.447,.614),
               (.162,.614),(.146,.746),(-.021,.746),(-.082,.691),(-.082,.476),
               (.004,.428),(1.054,.428)]
    m.loft([hoop((0,y,z),(0,0,-1),r,14) for z,r in profile],
           [INK,DEEP,'2F737B',RED,'346372',INK,'235165','638B94','3E687B',
            INK,'1A2D3C'],None,'0F2031')
    for i in range(8):
        x = .594*cos(i*pi/4)
        v = y+.594*sin(i*pi/4)
        rod(m,(x,v,-.079),(x,v,-.139),.059,INK,6,cap='ACC9BF')

    # The ochre outflow is part of the model. The larger dirty zone is gameplay.
    sections = []
    for z,h,w,depth in [(.287,.786,.408,.292),(-.191,.771,.412,.219),
                        (-.547,.613,.396,.175),(-.812,.352,.378,.129),
                        (-1.061,-.056,.43,.122)]:
        sections.append([(u*w,h+v*depth,z) for u,v in
                         [(1,0),(.63,-1),(-.63,-1),(-1,0),(-.55,.201),(.28,.196)]])
    m.loft(sections,[('845227','88552C','965528','B37628','BC8735','AC7631'),
                     ('905127','88552C','965528','C38C34','D69B43','B98039'),
                     ('97612D','875732','965528','B78230','CB9134','AE742E'),
                     ('815732','88552C','965528','C68E3E','DFAB54','B77A32')],None,None)
    for x,z,r,h in [(-.352,-.895,.184,.142),(.339,-.979,.199,.103),(-.099,-1.17,.29,.083),
                    (.204,-1.209,.145,.052),(-.542,-1.093,.093,.052)]:
        m.loft([oval((x,-.05,z),r,r*.86,6),oval((x,h,z),r*.573,r*.568,6)],
               'D1974E',None,'FFCF75')


def buoy(m):
    # The yellow chain along the rest area must read from a distance.
    profile = [(-.205,.119),(-.049,.251),(.095,.268),(.184,.256),(.302,.218),
               (.366,.123),(.398,.102)]
    m.loft([oval((0,y,0),r,r,10) for y,r in profile],
           [DEEP,'E88B22',GOLD,CREAM,GOLD,'FFDA60'],INK,TEAK)
    rod(m,(0,.387,0),(0,.448,0),.074,DEEP,8)
    ring(m,(0,.478,0),.065,.022,GOLD,8,4)


def banana_leaf(m, start, axis, size, lift):
    # Paired halves fold down either side of a pale leaf rib.
    dx,_,dz = axis
    side = unit((-dz,0,dx))
    rows = []
    for t,w,h in [(0,.12,0),(.29,.87,.7),(.64,1,1),(.84,.725,.865),(1,.036,.565)]:
        p = add(add(start,mul(axis,t)),(0,lift*h,0))
        rows.append([add(add(p,mul(side,size*w*s)),(0,-.071*w*abs(s),0)) for s in (-1,0,1)])
    for a,b in zip(rows,rows[1:]):
        for i,col in enumerate((GREEN,'A4CF47')):
            f = [a[i],a[i+1],b[i+1],b[i]]
            m.face(f,col)
            m.face(f[::-1],LEAF)


def raft(m):
    # Five banana pseudostems are lashed across two battens. The front is at -Z.
    for i,x in enumerate((-.534,-.267,0,.267,.534)):
        r = (.141,.139,.145,.139,.141)[i]
        length = (2.912,3.07,2.998,3.12,2.911)[i]
        start = -length/2
        colors = ('83AA42','9AB646','A3C05F','8FA93E','92AF52')
        for z1,z2,paint in [(start,start+.041,LEAF),(start+.041,-start-.04,colors[i]),
                            (-start-.04,-start,LEAF)]:
            rod(m,(x,.023,z1),(x,.023,z2),r,paint,7,cap='F0DC8E')
    for z in (-.948,.939):
        rod(m,(-.759,.183,z),(.759,.183,z),.059,TEAK,7,cap=CUT)
        for x in (-.555,0,.555):
            for k in (-1,1):
                rod(m,(x-k*.085,.017,z-.127),(x,.245,z),.022,CUT,5)
                rod(m,(x,.245,z),(x+k*.085,.017,z+.127),.022,HONEY,5)
    # A shallow woven basket, ripe bananas and the green leaves used for shade.
    m.loft([oval((0,y,.432),r,r*.93,8) for y,r in
            [(.151,.278),(.334,.379),(.384,.385)]], [HONEY,CUT], TEAK,'A8662A')
    bananas(m,(-.116,.699,.318),1.282)
    bananas(m,(.114,.781,.522),1.521)
    rod(m,(-.133,.692,.31),(.117,.803,.53),.032,LEAF,6)
    base = (-.32,.264,-.91)
    rod(m,(-.32,.096,-.886),base,.054,LEAF,6)
    for direction,w,height in [((.653,0,.418),.212,.391),
                               ((-.381,0,.497),.193,.554),
                               ((.16,0,-.646),.185,.392),
                               ((.58,0,-.142),.154,.596)]:
        banana_leaf(m,base,direction,w,height)


BUILDERS = {'rock': rock, 'log': log, 'gate-pier': gate_pier, 'station': station, 'stilt-house': stilt_house, 'shop-boat': shop_boat, 'pipe': pipe, 'buoy': buoy, 'raft': raft}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('props', nargs='*', help=', '.join(BUILDERS))
    for prop in parser.parse_args().props or BUILDERS:
        if prop not in BUILDERS:
            parser.error('Unknown model: ' + prop)
        model = Model()
        BUILDERS[prop](model)
        model.save(prop)
