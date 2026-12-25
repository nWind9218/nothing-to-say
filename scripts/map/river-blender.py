"""Build a self-contained, editable copy of the six game maps.
node scripts/map/chart.mjs [seed]
blender -b --factory-startup --python-exit-code 1 -P scripts/map/river-blender.py
Pass the MCP-generated hamlets.blend instead of --factory-startup to reuse the studio assets.
"""
from pathlib import Path
import json
import sys
from math import sin, cos, pi, hypot
from random import Random
import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/map'))
from landmarks import make_pack, pigments
from hamlets import build_scenes, group
from preview import studio_preview

DATA = json.loads((ROOT/'.motion-work/campaign.json').read_text(encoding='utf-8'))
ENV = ROOT/'src/environment'
MANIFEST = json.loads((ENV/'manifest.json').read_text(encoding='utf-8'))
DEST = Path(sys.argv[sys.argv.index('--')+1]).resolve() if '--' in sys.argv else ROOT
OUT = DEST/'art/map'
OUT.mkdir(exist_ok=True,parents=True)
assert len(DATA) == 6 and sum(l['length'] for l in DATA) == 12000
assert sum(z[0]=='rest' for l in DATA for z in l['zones']) == 10
if len(bpy.data.scenes) == 1:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    first = bpy.context.scene
    make_pack(first)
    (DEST/'web').mkdir(exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(DEST/'web/riverside.glb'),use_selection=True,export_vertex_color='ACTIVE')
    build_scenes([(l['name'],l['length'],l['seed'],l['sites'],l['zones']) for l in DATA],first)

palette = pigments()
palette.name = 'Rạch dừa · màu địa hình'
models = {}
for ref in MANIFEST['map']['props'] + MANIFEST['obstacles']:
    key = ref.get('proto',ref.get('type'))
    bpy.ops.import_scene.gltf(filepath=str(ENV/ref['model']))
    objs = list(bpy.context.selected_objects)
    assert len(objs) == 1 and objs[0].type == 'MESH', key
    obj = objs[0]
    # Babylon adds light with a black base in its unlit FX. In Cycles use the
    # texture's alpha as coverage for a pale translucent layer instead.
    for mat in obj.data.materials:
        if not mat or not mat.use_nodes: continue
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        if not any(n.type == 'EMISSION' for n in nodes): continue
        tex = next((n for n in nodes if n.type=='TEX_IMAGE'),None)
        out = next(n for n in nodes if n.type=='OUTPUT_MATERIAL')
        mix = nodes.new('ShaderNodeMixShader')
        clear = nodes.new('ShaderNodeBsdfTransparent')
        glow = nodes.new('ShaderNodeEmission')
        amount = nodes.new('ShaderNodeMath')
        amount.operation = 'MULTIPLY'
        amount.inputs[0].default_value = 1
        amount.inputs[1].default_value = .17 if key in ('rain','waves','wind') else .53
        glow.inputs[0].default_value = (.79,1,.94,1)
        if tex: links.new(tex.outputs['Alpha'],amount.inputs[0])
        links.new(amount.outputs[0],mix.inputs[0])
        links.new(clear.outputs[0],mix.inputs[1])
        links.new(glow.outputs[0],mix.inputs[2])
        links.new(mix.outputs[0],out.inputs['Surface'])
    models[key] = obj.data
    obj.data.name = key
    bpy.data.objects.remove(obj,do_unlink=True)
# Không liên kết ảnh ngoài, kể cả các hoạ tiết cờ và sóng trong GLB.
for im in bpy.data.images:
    if im.source == 'FILE' and not im.packed_file and im.has_data:
        im.pack()


def put(col,key,loc,rot=0,scale=(1,1,1),label=None):
    o = bpy.data.objects.new(label or key,models[key])
    col.objects.link(o)
    o.location = loc
    o.rotation_euler.z = rot
    o.scale = scale
    return o


def point_instances(col,key,items):
    """One editable point cloud per species. Shared node group, no realised copies."""
    mesh = bpy.data.meshes.new(key+' · vị trí')
    mesh.from_pydata([p[:3] for p in items],[],[])
    attr = mesh.attributes.new('Huong','FLOAT_VECTOR','POINT')
    attr.data.foreach_set('vector',np.asarray([(0,0,p[3]) for p in items],dtype='f').ravel())
    attr = mesh.attributes.new('TiLe','FLOAT','POINT')
    attr.data.foreach_set('value',np.asarray([p[4] for p in items],dtype='f'))
    obj = bpy.data.objects.new(key+' × '+str(len(items)),mesh)
    col.objects.link(obj)
    mod = obj.modifiers.new('Bụi cây','NODES')
    if key in groups:
        mod.node_group = groups[key]
        return
    ng = bpy.data.node_groups.new('Trồng · '+key,'GeometryNodeTree')
    groups[key] = mod.node_group = ng
    for io in ('INPUT','OUTPUT'):
        ng.interface.new_socket(name='Geometry',in_out=io,socket_type='NodeSocketGeometry')
    def node(kind,x,y):
        n = ng.nodes.new(kind)
        n.location = (x,y)
        return n
    inp = node('NodeGroupInput',-550,300)
    out = node('NodeGroupOutput',250,300)
    grow = node('GeometryNodeInstanceOnPoints',0,300)
    source = node('GeometryNodeObjectInfo',-560,60)
    proto = bpy.data.objects.new(key+' · mẫu',models[key])
    library.objects.link(proto)
    source.inputs['Object'].default_value = proto
    link = ng.links.new
    link(inp.outputs[0],grow.inputs['Points'])
    link(source.outputs['Geometry'],grow.inputs['Instance'])
    for y,attr,kind,socket in [(0,'Huong','FLOAT_VECTOR','Rotation'),(-190,'TiLe','FLOAT','Scale')]:
        field = node('GeometryNodeInputNamedAttribute',-260,y)
        field.data_type = kind
        field.inputs['Name'].default_value = attr
        link(field.outputs['Attribute'],grow.inputs[socket])
    link(grow.outputs['Instances'],out.inputs[0])


def smooth(a,b,x):
    t = np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)


def tint(c):
    return np.array([int(c[i:i+2],16) for i in [0,2,4]],dtype='f')/255


def mix(a,b,t):
    return a+(b-a)*t[:,None]


def ground(col,level):
    # Union of sampled discs, as in journey.tile(). Main and bypass share one mesh.
    samples = [(x,-y,r) for x,y,r,s,*_ in level['samples'] if -10<=s<=level['length']+10]
    x0,y0 = np.floor(np.min(samples,axis=0)[:2]).astype(int)-45
    nx,ny = np.ceil(np.max(samples,axis=0)[:2]).astype(int)+46-[x0,y0]
    d = np.full((ny,nx),100,dtype='f')
    for x,y,r in samples:
        x,y = x-x0,y-y0
        u,v = int(x),int(y)
        sy,sx = np.ogrid[v-43:v+44,u-43:u+44]
        block = d[v-43:v+44,u-43:u+44]
        np.minimum(block,np.sqrt((sx-x)**2+(sy-y)**2)-r,out=block)

    def geometry(name,water):
        mask = d < (1.6 if water else 32)
        iy,ix = np.where(mask[:-1,:-1]&mask[1:,1:]&mask[1:,:-1]&mask[:-1,1:])
        q = iy*nx+ix
        ids,loops = np.unique(np.column_stack((q,q+1,q+nx+1,q+nx)),return_inverse=True)
        dist = d.ravel()[ids]
        x,y = ids%nx+x0,ids//nx+y0
        jitter = .43*np.sin(.67*x+.28*y)+.36*np.cos(.39*y-.45*x)
        if water:
            h = np.zeros_like(dist)
            rgb = mix(tint('3a9a82'),tint('a5cf98'),smooth(-3,-.1,dist))
            rgb = mix(rgb,tint('fbfbe2'),.59*smooth(-.38,0,dist))
        else:
            h = np.where(dist<0,-.28*np.minimum(1,-dist/1.5)-2.72*smooth(-1.5,-5,dist),
                         .28*np.minimum(1,dist/2.2)+.57*smooth(2.2,4.6,dist))
            h += .14*jitter*smooth(3,9,dist)
            e = dist+.4*jitter
            rgb = mix(tint('ecd096'),tint('a8693f'),smooth(1.7,2.6,e))
            rgb = mix(rgb,tint('83b44a'),smooth(3,3.9,e))
            rgb = mix(rgb,tint('a9bd55'),smooth(8,26,e))
            rgb *= 1+.055*jitter[:,None]
        mesh = bpy.data.meshes.new(name)
        mesh.vertices.add(len(ids))
        mesh.vertices.foreach_set('co',np.column_stack((x,y,h)).astype('f').ravel())
        mesh.loops.add(loops.size)
        mesh.loops.foreach_set('vertex_index',loops.astype('i').ravel())
        mesh.polygons.add(len(q))
        mesh.polygons.foreach_set('loop_start',np.arange(len(q),dtype='i')*4)
        mesh.update(calc_edges=True)
        mesh.materials.append(palette)
        colors = mesh.color_attributes.new(name='Mau',type='BYTE_COLOR',domain='POINT')
        colors.data.foreach_set('color_srgb',np.column_stack((rgb,np.ones(len(ids)))).astype('f').ravel())
        mesh.attributes.new('CachBo','FLOAT','POINT').data.foreach_set('value',dist)
        col.objects.link(bpy.data.objects.new(name,mesh))
        return len(q)
    n = geometry('Bờ cát và lòng rạch',False)+geometry('Nước và nhánh vòng',True)
    def edge(x,y):
        ix,iy = round(x)-x0,round(y)-y0
        return d[iy,ix] if 0<=ix<nx and 0<=iy<ny else 100
    assert max(edge(x,y) for x,y,r in samples)<-2
    return edge,n


def grove(col,l,edge):
    rnd = Random(l['seed']+l['id']*7919)
    trees = {}
    for side in (-1,1):
        for lo,hi,step,kinds in [
            (3.1,4.8,1.95,['nip1','nip2','hoa','co']),
            (4,5.1,12.6,['dng1','dng2']),
            (5.3,8,3.5,['nip3','nip4','chuoi']),
            (9,16,4.8,['dth1','dth2','bui2','dlun','bui3']),
            (17,27,4.2,['dxa','dxa','dth2','dlun'])]:
            s = 0
            while s<l['length']:
                s += rnd.uniform(.73,1.27)*step
                if s>=l['length']: break
                if lo<9 and any(b==side and abs(cs-s)<r for _,cs,b,r in l['gaps']): continue
                if lo<9 and any(abs(c[0]-s)<4 for c in l['bridges']): continue
                x,y,a,w = l['path'][round(s)]
                out = rnd.uniform(lo,hi)
                x -= side*cos(a)*(w+out)
                y -= side*sin(a)*(w+out)
                d = edge(x,y)
                if d < out-1.4 or d>30 or d<2.5: continue
                k = rnd.choice(kinds)
                yaw = a+side*pi/2+rnd.uniform(-.45,.45) if k.startswith('dng') else rnd.random()*2*pi
                t = min(1,max(0,(d-2.2)/2.4))
                trees.setdefault(k,[]).append((x,y,.22+.57*t*t*(3-2*t),yaw,rnd.uniform(.84,1.23)))
    for k,items in trees.items():
        point_instances(col,k,items)
    return sum(len(t) for t in trees.values())


def villages(col,l):
    # Same bank, stations and bridge chainage as the web. Use linked studies of the set dressing.
    for kind,s,x,y,a,w in l['huts']:
        def local(key,dx,dy,h,size=1):
            return put(col,key,(x+cos(a)*dx-sin(a)*dy,y+sin(a)*dx+cos(a)*dy,h),a,(size,)*3,kind+' · '+str(round(s))+' m')
        if kind in ['nha','quan','lokeo','xo']:
            local('nhala',0,.45,.82,1.32 if kind=='lokeo' else 1)
        if kind not in ['xo','lokeo']:
            local('ben',0,-3.45,.17)
        if kind in ['be','nuidua','xo','lokeo']:
            for j in range(9):
                local('trai3' if j%2 else 'trai0',2+j%3*.46,-.9-j//3*.39,1.05+.22*(j%3==1),1.26)
            local('chuoi',-3,0,.75,1.2)
    for s,x,y,a,w in l['bridges']:
        obj = put(col,'cau',(x,y,0),a,(w/7,1,1),'Cầu · '+str(round(s))+' m')
        obj['s'] = s


def bridge_mesh():
    # Bamboo footbridge with clear headroom and sloping approaches.
    from mathutils import Matrix
    import bmesh
    bm = bmesh.new()
    def pole(a,b,r):
        p,q = Vector(a),Vector(b)
        m = Matrix.Translation((p+q)*.5) @ (q-p).to_track_quat('Z','Y').to_matrix().to_4x4()
        bmesh.ops.create_cone(bm,cap_ends=True,segments=7,radius1=r,radius2=r,depth=(q-p).length,matrix=m)
    for y in (-.45,0,.45):
        pole((-7,y,4.15),(7,y,4.15),.24)
        for d in (-1,1):
            pole((d*7,y,4.15),(d*12,y,.75),.24)
    for y in (-.55,.55):
        for x in (-7,-3.5,0,3.5,7):
            pole((x,y,-.4 if abs(x)==7 else 4.1),(x,y,5.2),.1)
        pole((-7,y,5.2),(7,y,5.2),.085)
        for d in (-1,1):
            pole((d*7,y,5.2),(d*12,y,1.8),.085)
    mesh = bpy.data.meshes.new('Cầu tre')
    bm.to_mesh(mesh)
    bm.free()
    mat = bpy.data.materials.new('Tre')
    mat.diffuse_color=(.56,.31,.105,1)
    mesh.materials.append(mat)
    models['cau'] = mesh


def features(col,fx,l):
    for kind,s,x,y,a,w in l['zones']:
        o = put(col,'rest',(x,y,0),a,(-1,1,1),kind+' · '+str(s)+' m')
        o['s'],o['kind'] = s,kind
    for f in l['obstacles']:
        k = f['type']
        x,y,a,w = f['at']
        offset = f.get('y',0)
        if k=='vortex': offset+=2.5  # preset mesh already offset
        flip = f.get('side')=='right' or f.get('mirror')=='left-right'
        if k=='gate': flip = f['mirror']=='right-left'
        x,y = x+cos(a)*offset,y+sin(a)*offset
        dest = fx if k in ['rain','wind','waves','current','boost','rapid'] else col
        obj = put(dest,k,(x,y,0),a,(-1 if flip else 1,1,1),f['id'])
        obj['s'],obj['end'],obj['kind'] = f['s'],f.get('end',f['s']),k
        obj['params'] = json.dumps(f['params'],ensure_ascii=False)
        obj['note'] = f['name']


def guide(col,l):
    curve = bpy.data.curves.new('Trục sông · 1 m','CURVE')
    curve.dimensions='3D'
    for points in [l['path']]+[[[x,-y] for x,y,r,s,a,*flag in l['samples']
            if flag and g['params']['branchStart']<=s<=g['params']['branchEnd']]
            for g in l['obstacles'] if g['type']=='gate']:
        line = curve.splines.new('POLY')
        line.points.add(len(points)-1)
        line.points.foreach_set('co',np.array([(p[0],p[1],.12,1) for p in points],dtype='f').ravel())
    col.objects.link(bpy.data.objects.new('Luồng · '+str(l['length'])+' m',curve))


groups = {}
library = group(bpy.context.scene,'00 · Kho cây')
library.hide_render = library.hide_viewport = True
bridge_mesh()
for sc,l in zip(sorted(bpy.data.scenes,key=lambda s:s.name),DATA):
    prefix = 'M'+str(l['id'])+' · '
    assert sc.name.startswith(prefix) and sc['seed']==l['seed']
    terrain = group(sc,prefix+'Bờ và nước')
    edge,quads = ground(terrain,l)
    guide(terrain,l)
    trees = grove(group(sc,prefix+'Rừng dừa'),l,edge)
    villages(group(sc,prefix+'Bến và cầu'),l)
    features(group(sc,prefix+'Trạm và vật cản'),group(sc,prefix+'Dòng và thời tiết'),l)
    sc.world = bpy.data.worlds.new(prefix+'Trời trưa')
    sc.world.color = (.51,.75,.7)
    sc.view_settings.view_transform='Standard'
    sc.render.engine='CYCLES'
    sc.cycles.samples=8
    sc.cycles.use_denoising=True
    sc.cycles.max_bounces=2
    sc.render.resolution_x,sc.render.resolution_y = 1600,900
    sc.render.resolution_percentage=100
    sc['instances'],sc['features'] = trees,len(l['obstacles'])
    print(sc.name,quads,'faces',trees,'trees',sc['features'],'features',flush=True)
studio_preview()
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Rach-dua-12km.blend'),compress=True)
