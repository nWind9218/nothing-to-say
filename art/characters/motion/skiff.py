"""A wooden river skiff. Model units are 1/2.2 m to match the reviewed rigs.

The hull is 5.50 × 1.10 m, excluding the drive shaft. Two watertight sections
share a concealed seam at midships for a purely visual F2 breakaway shot.
"""
import bpy
from math import sin, cos, pi
from mathutils import Vector
from stage import paint

CREAM, RED, GOLD = 'ffedbf', 'ed4929', 'ffb72d'
DARK, BLUE, MINT = '0b3546', '076e73', '35bfaf'
WOOD, OAK, TEAK = '9f4e26', 'c97335', 'eea758'


def part(name, vs, fs, tone, rounded=False, bevel=0):
    geo = bpy.data.meshes.new(name)
    geo.from_pydata(vs, [], fs)
    geo.materials.append(paint(tone))
    o = bpy.data.objects.new(name, geo)
    bpy.data.collections['Xuồng máy'].objects.link(o)
    o['part'] = name
    if rounded:
        geo.polygons.foreach_set('use_smooth', [True]*len(geo.polygons))
    if bevel:
        b = o.modifiers.new('Bo góc', 'BEVEL')
        b.width = bevel
        b.segments = 3
    return o


def box(name, center, radius, h, b=.025):
    vs = [tuple(center[i]+p[i]*radius[i] for i in range(3))
          for p in ((-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),
                    (-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1))]
    return part(name, vs, [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),
                           (2,3,7,6),(3,0,4,7)], h, bevel=b)


def sph(name, center, radius, h, rock=False):
    vs, fs = [], []
    n, m = (11,7) if rock else (20,12)
    for i in range(m+1):
        for j in range(n):
            a, b = i*pi/m, (2*j+i%2)*pi/n
            s = 1 + .105*cos(3*j+4*i)*sin(a) if rock else 1
            vs.append(tuple(center[k]+s*radius[k]*v for k,v in
                            enumerate((sin(a)*cos(b),sin(a)*sin(b),cos(a)))))
            if i < m:
                idx, nb = i*n+j, i*n+(j+1)%n
                fs.append((idx,idx+n,nb+n,nb))
    return part(name, vs, fs, h, not rock)


def rod(name, a, b, width, h):
    a, b = Vector(a), Vector(b)
    q = (b-a).to_track_quat('Z','Y')
    vs = [v+q@Vector((width*cos(i*pi/8), width*sin(i*pi/8), 0))
          for v in (a,b) for i in range(16)]
    fs = [(i,(i+1)%16,16+(i+1)%16,16+i) for i in range(16)]
    fs += [tuple(reversed(range(16))), tuple(range(16,32))]
    return part(name, vs, fs, h, True, min(width*.28,.02))


def profile(x):
    u = abs(x)/6.05
    return 1.21*(1-(.954 if x < 0 else .50)*u**3.6), (.77 if x < 0 else .34)*u**4


def plank(name, start, end, section, h, bevel=.012):
    vs, fs = [], []
    count = len(section)
    for j in range(33):
        x = start+(end-start)*j/32
        w, r = profile(x)
        vs += [(x,y*w,z+r) for y,z in section]
        if j:
            for k in range(count):
                a, b = (j-1)*count+k, (j-1)*count+(k+1)%count
                fs.append((a,b,b+count,a+count))
    fs.extend([tuple(reversed(range(count))),tuple(range(32*count,33*count))])
    return part(name, vs, fs, h, bevel=bevel)


def strip(name, a, b, y, h1, h2, width, tone):
    plank(name, a, b, ((y-width,h1),(y+width,h1),(y+width,h2),(y-width,h2)),tone)


def build():
    col = bpy.data.collections.new('Xuồng máy')
    bpy.context.scene.collection.children.link(col)
    for name,a,b in [('bow',-6.05,0.),('stern',0.,6.05)]:
        plank(name,a,b,[(-.97,.49),(-.66,-.44),(.66,-.44),(.97,.49),
                        (.88,.49),(.58,-.29),(-.58,-.29),(-.88,.49)],DARK)
        for d in [-1,1]:
            for lo, hi, tone in [(-.42,-.14,DARK),(-.14,.06,BLUE),(.06,.115,CREAM),
                                 (.115,.34,MINT),(.34,.46,RED)]:
                y1,y2 = .683+(lo+.42)*.338, .683+(hi+.42)*.338
                ring = [(y1,lo),(y2,hi),(y2-.036,hi),(y1-.036,lo)]
                section = [(d*y,z) for y,z in (ring if d>0 else reversed(ring))]
                plank(name,a,b,section,tone,.008)
            strip(name,a,b,d*.941,.463,.55,.059,GOLD)
            strip(name,a,b,d*.874,.371,.46,.029,WOOD)
        for j in range(-3,4):
            strip(name,a,b,j*.173,.048,.098,.081,TEAK if j%2 else OAK)
        for x in [a+.63,a+1.14,a+2.12,a+4,a+5.5]:
            w, r = profile(x)
            for sign in [-1,1]:
                rod(name,(x,w*.69*sign,r+.07),(x,w*.85*sign,r+.461),.047,WOOD)
                sph(name,(x,.96*w*sign,r+.539),(.048,.048,.029),CREAM)
        # Transom and raised triangular foredeck.
        top = 6.008 if name == 'stern' else -6.008
        w, r = profile(top)
        box(name,(top,0,r+.044),(.042,w,.455),WOOD)
        strip(name,-6.048 if name=='bow' else 4.54,-4.47 if name=='bow' else 6.048,
              0,.43,.512,.89,TEAK)
    for x,z in ((-3.2,.635),(.18,.659),(3.2,.928)):
        name = 'bow' if x<0 else 'stern'
        w,_ = profile(x)
        for side in (-1,1):
            box(name,(x+.088,.67*side*w,(z+.08)*.5),(.18,.064,(z-.1)*.5),WOOD)
        box(name,(x+.088,0,z-.053),(.266,.88*w,.068),OAK)
        for d in [-1,1]:
            box(name,(x+.088+.126*d,0,z+.035),(.122,.893*w,.038),TEAK)
    # Padded pilot's saddle and a thin seat pad at midships.
    box('stern',(3.222,0,1.075),(.302,.722,.096),DARK,.072)
    box('stern',(3.222,0,1.139),(.305,.722,.042),BLUE,.038)
    box('stern',(.239,0,.763),(.273,.603,.046),DARK,.038)
    for side in [-1,1]:
        sph('bow',(-5.295,side*.455,.666),(.38,.064,.137),CREAM)
        sph('bow',(-5.38,side*.455,.665),(.145,.087,.1),DARK)
    rod('bow',(-5.76,0,1.0),(-5.76,0,1.52),.039,WOOD)
    for z,h in ((1.21,RED),(1.31,CREAM),(1.38,RED)):
        rod('bow',(-5.76,0,z),(-5.76,0,z+.065),.073,h)
    for x in [-4.72, 4.92]:
        name = 'bow' if x<0 else 'stern'
        w,r = profile(x)
        for d in [-1,1]:
            for j in range(3):
                rod(name,(x+j*.074,d*(w*.96+.027),r+.05),
                    (x+j*.074,d*(w*.96+.027),r+.585),.037,CREAM)
    box('motor',(5.24,0,.885),(.344,.35,.269),DARK,.09)
    box('motor',(5.27,0,1.345),(.587,.476,.338),RED,.16)
    box('motor',(5.28,0,1.54),(.593,.486,.101),CREAM,.064)
    box('motor',(5.28,0,1.65),(.555,.449,.13),BLUE,.105)
    for sign in [-1,1]:
        for j in range(4):
            box('motor',(5.12+j*.131,sign*.48,1.268),(.036,.023,.114),DARK,.02)
    rod('motor',(4.66,0,1.29),(4.53,0,1.29),.217,DARK)
    sph('motor',(4.5,0,1.29),(.06,.111,.111),GOLD)
    # The transom clamp and bearing are fixed to the engine housing.
    box('motor',(5.89,0,1.03),(.145,.32,.30),DARK,.038)
    box('motor',(6.025,0,1.2),(.205,.178,.117),DARK,.045)
    rod('motor',(6.181,-.235,1.2),(6.181,.235,1.2),.123,DARK)
    for d in (-1,1):
        sph('motor',(6.181,d*.235,1.2),(.102,.046,.102),GOLD)
    sph('motor',(4.85,-.39,1.25),(.154,.153,.153),DARK)
    # Two-section leg and lower gear case, hinged at the yellow trunnion.
    pivot=Vector((6.181,0,1.2))
    hub=Vector((6.439,0,-.29))
    def along(t):
        return pivot.lerp(hub,t)
    rod('shaft',pivot,hub,.088,'708894')
    rod('shaft',along(.05),along(.64),.126,DARK)
    rod('shaft',along(.55),along(.625),.138,GOLD)
    rod('shaft',along(.85),along(.955),.113,BLUE)
    rod('shaft',(6.26,0,-.29),(6.438,0,-.29),.119,DARK)
    rod('screw',(6.375,0,-.29),(6.525,0,-.29),.089,GOLD)
    sph('screw',(6.502,0,-.29),(.046,.067,.067),CREAM)
    # A pitched three-bladed propeller. All faces turn about local X.
    for blade in range(3):
        vs,fs=[],[]
        for j in range(9):
            r=.054+.211*j/8
            w=.024+.059*sin(j*pi/8)**.63
            b=2*pi*blade/3+.67*j/8
            for k in range(12):
                u=k*pi/6
                v=w*cos(u)
                vs.append((6.44+.013*sin(u)+.50*v,r*cos(b)-v*sin(b),-.29+r*sin(b)+v*cos(b)))
                if j:
                    p=(j-1)*12+k
                    q=(j-1)*12+(k+1)%12
                    fs.append((p,q,q+12,p+12))
        fs.extend((tuple(reversed(range(12))),tuple(range(96,108))))
        part('screw',vs,fs,'ff8126' if blade==0 else 'ffd052',True)
    # Prototype geometry in joint-local coordinates. The rod length is
    # driven by the endpoints, never by a character's uniform scale.
    for name,r,tone in [('link',.051,DARK),('mast',.066,WOOD),('boom',.054,GOLD)]:
        rod(name,(0,0,0),(0,0,1),r,tone)
    sph('joint',(0,0,0),(.093,.093,.093),GOLD)
    sph('rock',(0,0,0),(1.22,1.12,1.35),'566370',True)
    sph('rock',(.32,.15,.51),(.83,.74,.73),'778087',True)
    sph('rock',(-.68,.52,.12),(.725,.716,.79),'89958d',True)
    return col
