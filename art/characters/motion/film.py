"""GPU preview of the skinned Blender capture. No sprite or frame interpolation.
Run with Python 3, numpy, moderngl and Pillow. See README for the build steps.
"""
from pathlib import Path
import argparse
import gzip
import json
from math import sin, cos, pi
import subprocess
import time

import moderngl as gl
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]

VERT = """#version 330
uniform mat4 vp, model, light;
in vec3 pos, normal, color;
out vec3 n, albedo, w, sun;
void main() {
    vec4 p = model * vec4(pos,1);
    w=p.xyz; n=mat3(model)*normal;
    albedo=color;
    sun=(light*p).xyz*.5+.5;
    gl_Position=vp*p;
}"""

ZVERT = """#version 330
uniform mat4 vp, model;
in vec3 pos;
void main(){gl_Position=vp*model*vec4(pos,1);}
"""
SHADOW = """
uniform sampler2DShadow shade;
float vis(vec3 p,float bias) {
    float v=0.;
    for(int i=0;i<12;i++) {
        float a=2.4*float(i);
        vec2 delta=vec2(cos(a),sin(a))*sqrt(float(i))*.00044;
        v+=texture(shade,p+vec3(delta,-bias));
    }
    return v/12.;
}
"""

FRAG = """#version 330
in vec3 n, albedo, w, sun;
out vec4 outColor;
uniform vec3 camera;
uniform float reflection;
"""+SHADOW+"""
void main(){
    if(w.z<-.078 && (w.x<6.09 || w.x>8.15 || w.z<-.63))discard;
    vec3 N=normalize(n);
    vec3 V=camera;
    vec3 L=normalize(vec3(-.55,-.7,1.0));
    float d=dot(N,L);
    float shadow=vis(sun,.00053+.0014*(1.-clamp(d,0.,1.)));
    float diff = smoothstep(-.3,1.,d);
    float spec=pow(max(0.,dot(N,normalize(V+L))),28.);
    float rim=pow(1.-max(0.,dot(N,V)),3.);
    vec3 hemi=mix(vec3(.49,.41,.36),vec3(.81,.9,.98),N.z*.5+.5);
    vec3 fill=vec3(.23,.16,.105)*max(0.,dot(N,normalize(vec3(.8,-.3,.1))));
    vec3 lit=hemi*.79+fill+vec3(1.03,.9,.78)*diff*(.15+.85*shadow);
    vec3 c=albedo*lit+vec3(.055,.05,.043)*spec*shadow;
    c+=rim*vec3(.29,.219,.132)*smoothstep(-.32,.93,N.z);
    c+=.15*albedo*max(0.,dot(N,V));
    c*=.72+.28*smoothstep(-.06,.52,w.z);
    c=c/(.96+.21*c);
    vec3 rgb=pow(c,vec3(.474));
    if(w.z<-.078)rgb=mix(rgb,vec3(.08,.68,.66),.43);
    outColor=vec4(rgb,1.);
}"""

WVERT="""#version 330
out vec2 uv;
void main(){
    vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    uv=p;
    gl_Position=vec4(p*2.-1.,.999,1.);
}"""
WATER="""#version 330
uniform mat4 invView,light;
uniform sampler2D reflected;
uniform float sec,flow,foam,splash,jet,heading,side,angle;
uniform vec2 hub;
uniform vec2 center;
in vec2 uv;
out vec4 result;
"""+SHADOW+"""
float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * .1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
}
float surface_noise(vec2 x){
    vec2 p=floor(x), f=fract(x);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),
        mix(hash(p+vec2(0,1)),hash(p+vec2(1,1)),f.x),f.y);
}
void main(){
    vec3 ray=(invView*vec4(uv*2.-1.,0.,1.)).xyz;
    vec3 look=invView[2].xyz;
    vec3 p=ray-look*((ray.z+.075)/look.z);
    vec2 stream=p.xy-vec2(flow,side+.08*sec);
    float ripple=surface_noise(stream*vec2(.85,3.3)+vec2(.1,.32)*sec);
    float waves=surface_noise(stream*vec2(.5,2.3)-vec2(.14,.52)*sec);
    float low=surface_noise(stream*.4);
    vec3 deep=vec3(.177,.632,.67);
    vec3 high=vec3(.532,.86,.756);
    vec3 col=mix(deep,high,clamp(.07+.46*uv.y+.43*low+.15*(ripple-.4),0.,1.));
    float far=smoothstep(.69,1.12,uv.y);
    col=mix(col,vec3(.88,.955,.798),far*.69);
    vec3 lc=(light*vec4(p,1)).xyz*.5+.5;
    if(lc.x>.01&&lc.y>.01&&lc.x<.99&&lc.y<.99&&lc.z<.99) col*=mix(vec3(.59,.76,.81),vec3(1),vis(lc,.001));
    vec2 dist=vec2(waves-.5,ripple-.5)*vec2(.019,.057);
    vec4 reflectCol=texture(reflected,uv+dist);
    col=mix(col,reflectCol.rgb,.42*reflectCol.a);
    float glint=smoothstep(.73,.84,ripple*.65+waves*.35);
    col+=vec3(.29,.205,.146)*glint;
    vec2 f=mat2(cos(heading),-sin(heading),sin(heading),cos(heading))*p.xy;
    float inside=length(vec2(f.x/5.1,f.y/.94));
    float edge=abs(inside-.98);
    float lace=1.-smoothstep(.016,.067,abs(edge-.08*ripple));
    float wake=abs(f.y)-(.31+max(0.,f.x+5.)*.188);
    wake=abs(wake+.24*(waves-.4));
    float crest=(1.-smoothstep(.01,.36,wake))*smoothstep(-5.7,-3.8,f.x);
    crest*=.56+.44*cos(f.x*5.-sec*14.+ripple*2.);
    vec2 r=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*(p.xy-hub);
    float trail=smoothstep(-.22,.36,r.x)*(1.-smoothstep(.11+.07*r.x,.37+.15*r.x,abs(r.y)))*(1.-smoothstep(.51,5.,r.x));
    trail*=.56+.48*sin(16.*r.x+waves*8.-24.*sec)+.35*ripple;
    float rings=abs(length((p.xy-center)*vec2(.8,1.))-(1.-splash)*2.-.26);
    float broken=1.-smoothstep(.07,.22,rings);
    col=mix(col,vec3(.878,1,.964),clamp((lace*.44+crest)*foam+broken*splash+jet*trail,0.,.91));
    result=vec4(col*(1.04-.23*dot(uv-.5,uv-.5)),1.);
}"""


def mat(shader, name, matrix):
    shader[name].write(np.ascontiguousarray(matrix.T, dtype='f4'))


def project(cam, width, ratio):
    proj=np.diag((2/width, 2*ratio/width,-1/34,1.))
    proj[2,3]=-22./34
    return proj@np.linalg.inv(cam)


def soft(t):
    x=min(1., max(0.,t))
    return x*x*(3-2*x)


def models(data):
    with gzip.open(ROOT/'play'/'trio.bin.gz','rb') as inp:
        raw=inp.read()
    header=json.loads(raw[4:4+int.from_bytes(raw[:4],'little')])
    # Batch by rigid part so hidden faces and hands cost no draw calls.
    table={tuple(v):i for i,v in enumerate(data['ids'])}
    groups={}
    for m in header['meshes']:
        key=table[m['role'],m['track']]
        v=np.ndarray((m['count'],3),'<i2',raw,m['vertices'],(12,2))/5000.
        n=np.ndarray((m['count'],3),'i1',raw,m['vertices']+6,(12,1))/127.
        c=np.ndarray((m['count'],3),'u1',raw,m['vertices']+9,(12,1))/255.
        idx=np.frombuffer(raw,'<u2',m['indexCount'],m['indices'])
        groups.setdefault(key,[]).append((np.column_stack([v,n,c]),idx))
    for k,parts in groups.items():
        offset=0
        indices=[]
        for v,idx in parts:
            indices.append(idx.astype('u4')+offset)
            offset+=len(v)
        yield k, np.concatenate([v for v,idx in parts]).astype('f4'), np.concatenate(indices)


def bulb(tone, tube=False, notch=False):
    v,idx=[],[]
    rgb=tuple((int(tone[i:i+2],16)/255)**2.2 for i in (0,2,4))
    for k in range(9):
        a=k*pi/8
        for j in range(17):
            b=j*(1.88 if notch else 2)*pi/16
            x,y,z=sin(a)*cos(b),sin(a)*sin(b),cos(a)
            if tube:
                s=0 if k in (0,8) else 1.
                v.append([cos(b)*s,sin(b)*s,k/8,cos(b),sin(b),0,*rgb])
            else:
                v.append([x,y,z,x,y,z,*rgb])
            if j<16 and k<8:
                l=17*k+j
                idx+= [l,l+17,l+1,l+1,l+17,l+18]
    return v,idx


def orient(pos, size, angle=0.):
    x,y,z=size
    c,s=cos(angle),sin(angle)
    return np.array([[x*c,-y*s,0,pos[0]],[x*s,y*c,0,pos[1]],[0,0,z,pos[2]],[0,0,0,1.]])


class Film:
    def __init__(self, folder, w=1600, h=900):
        self.w,self.h=w,h
        data=np.load(folder/'river.npz')
        self.rows,self.va,self.ortho=data['data'],data['cameras'],data['widths']
        self.ctx=ctx=gl.create_standalone_context(require=330)
        self.surf=ctx.program(vertex_shader=VERT,fragment_shader=FRAG)
        self.depth=ctx.program(vertex_shader=ZVERT,fragment_shader='#version 330\nvoid main(){}')
        self.water=ctx.program(vertex_shader=WVERT,fragment_shader=WATER)
        self.quad=ctx.vertex_array(self.water,[])
        self.objs=[]
        self.ids = {tuple(v):i for i,v in enumerate(data['ids'])}
        for k,verts,idx in models(data):
            self.upload(k,verts,idx)
        self.sh=ctx.depth_texture((2048,2048))
        self.sh.compare_func='<='
        self.sh.repeat_x=self.sh.repeat_y=False
        self.map=ctx.framebuffer(depth_attachment=self.sh)
        self.ref=ctx.texture((w//2,h//2),4)
        self.ref.repeat_x=self.ref.repeat_y=False
        self.mirror=ctx.framebuffer(self.ref,ctx.depth_renderbuffer(self.ref.size))
        self.buf=ctx.simple_framebuffer((w,h),components=4,samples=4)
        self.out=ctx.simple_framebuffer((w,h),components=4)
        self.lamp=np.array([[1/10,0,.55/10,0],[0,1/7,.7/7,0],[0,0,-1/8,.25],[0,0,0,1.]])
        self.water['reflected']=1
        self.water['shade']=0
        mat(self.water,'light',self.lamp)
        mat(self.surf,'light',self.lamp)
        self.surf['shade']=0
        self.takes=json.loads((folder/'takes.json').read_text(encoding='utf-8'))['shots']
        self.pilot='boat' in self.takes[0]['frames'][0]
        self.lengths=np.cumsum([len(s['frames']) for s in self.takes])
        self.setup_river()

    def upload(self,k,v,i):
        ctx=self.ctx
        vb=ctx.buffer(np.ascontiguousarray(v,'f4'))
        ib=ctx.buffer(np.ascontiguousarray(i,'u4'))
        obj=ctx.vertex_array(self.surf,[(vb,'3f 3f 3f','pos','normal','color')],ib)
        shadow=ctx.vertex_array(self.depth,[(vb,'3f 24x','pos')],ib)
        self.objs.append((k,obj,shadow))

    def setup_river(self):
        self.botanical=[]
        for side in [-1,1]:
            for k in range(5):
                # Broad lotus leaves, smaller satellites, waterline and petals.
                self.botanical.append((side, (k*6.6+side*2.8)%30-15,
                                       4.9+2.67*(1+sin(5*k+side)),.43+.16*cos(k+side)))
        self.shapes={tone:bulb(tone,notch=tone in ('489951','79b950','4fa977'))
                     for tone in ('489951','79b950','4fa977','ff80a4','ffc8ad','ffb22d','ddfff1',
                                  'ffedd6','727182','bc772d','a9511c','fff9ca','6ad4ec')}
        self.pool={k:[] for k in self.shapes}
        self.cache={}

    def extra(self,i,t,flow,sample,detail):
        poses=[None]*len(self.cache)
        used={name:0 for name in self.pool}
        def add(tone,mat):
            n=used[tone]
            used[tone]+=1
            if n==len(self.pool[tone]):
                self.pool[tone].append(len(poses))
                self.cache[tone,n]=len(poses)
                self.upload(-len(poses)-1,*self.shapes[tone])
                poses.append(None)
            poses[self.pool[tone][n]]=mat

        if self.pilot:
            lat=sample['boat']['y']*2.2
            # Static clumps on two shores, seen from the moving camera.
            for bank in ([] if detail else [-1,1]):
                for n in range(14):
                    k=n-int(flow//2)-6
                    bx=flow+k*2
                    by=lat-(7.34 if i==0 else 0) + bank*(15.52+.46*cos(2.23*k))
                    if abs(by)>10.1: continue
                    add('79b950',orient((bx,by,-.24),(2.12,1.11,.65)))
                    add('489951',orient((bx,by+.63*bank,.16),(1.51,1.12,.69)))
                    for j in range(4):
                        v=(j+3*k)*2.4
                        add('4fa977',orient((bx+.72*cos(v),by+.54*sin(v),.33),(.44,.29,.68+.23*cos(v)),v))
                    if k%3==0:
                        add('bc772d',orient((bx,by,.98),(.14,.14,1.22)))
                        for j in range(8):
                            v=j*pi/4+k
                            add('79b950' if j%2 else '489951',orient(
                                (bx+.57*cos(v),by+.57*sin(v),2.1+.14*cos(v)),(.97,.29,.13),v))
        for j,(s,x,y,r) in enumerate(self.botanical):
            x=(x+flow+15)%30-15
            y=s*(y+.11*sin(2*t+j))
            if self.pilot:
                y=y+lat
                if abs(y)<3.91 or abs(y)>11: continue
            if abs(x)>12: continue
            z=-.034+.021*sin(t*2.8-j)
            add('489951',orient((x,y,z),(r,r,.042),j+.12*t))
            add('79b950',orient((x+r,y-r*.81,z),(r*.52,r*.47,.039),j))
            add('4fa977',orient((x+.1,y+1.67*r,z),(r*.74,r*.63,.04),j+.04*t))
            if j%3==1: continue
            for h in range(6):
                u=h*pi/3
                add('ff80a4' if h%2 else 'ffc8ad',orient(
                    (x+r*.27*cos(u),y+r*.27*sin(u),z+.09),(.32*r,.16*r,.13),u))
            add('ffb22d',orient((x,y,z+.185),(.11,.11,.085)))

        def burst(start,x,y,scale=1.,z=0.,kind='water',count=15):
            dt=t-start
            if dt<0 or dt>1.32: return
            for j in range(count):
                u=(dt-.028*(j%4))/(.51+.24*scale+.11*sin(7*j))
                if not 0<u<1: continue
                a=j*2.4
                d=(1.26+.52*cos(j))*u*scale
                h=(.67+.55*sin(23*j)**2)*4*u*(1-u)*scale
                r=(.078+.033*sin(a))*scale*sin(pi*u)**.55
                col='ddfff1' if j%3 else '6ad4ec'
                elong=1.69
                if kind=='steam':
                    h=(1.35+.82*sin(j)**2)*u*scale
                    d*=.34
                    col='727182' if start==2.26 else 'ffedd6'
                    r*=2.17
                    elong=1.
                if kind=='mud': col='bc772d'
                if kind=='wood':
                    col='a9511c' if j%2 else 'ffb22d'
                    elong=3.09
                    r*=.65
                    h=h-1.27*u
                tr=orient((x+d*cos(a),y+.76*d*sin(a),z+h),(r,r,r*elong),a)
                turn=15*u if kind=='wood' else (u-.46)*2.83
                tr[:3,:3]=tr[:3,:3]@np.array([[cos(turn),0,sin(turn)],[0,1,0],[-sin(turn),0,cos(turn)]])
                add(col,tr)
        if self.pilot:
            b=sample['boat']
            impact=sample['hit']
            if i==0:
                for m in [.645,4.052,5.67]:
                    burst(m,6.59,0,.62,count=10)
                for m in [1.27,2.08,2.88,7.14,7.93,9.66]:
                    o=1
                    x,y=-4.48,1.69*o
                    h=b['yaw']
                    burst(m,x*cos(h)-y*sin(h),y*cos(h)+x*sin(h),.55,count=9)
            if impact:
                hit=impact['tick']/60
                burst(hit,-5.99,0,1.31 if i!=3 else 1.76)
                if i==1:
                    burst(hit+.59,-2.09,-2.65,1.36,count=22)
                    burst(hit+1.66,-2.09,-2.65,.68)
                    for n in (0,.31,.63,1.0):
                        burst(hit+n,5.31,0,.81,1.53,'steam',6)
                elif i==2:
                    burst(hit+.11,-5.59,.23,.98,1.35,'wood',9)
                    burst(hit+.12,6.74,0,.71)
                elif i==3:
                    burst(hit+.11,0,0,1.5,.3,'wood',16)
                    for j in (-1,0,1):
                        burst(hit+.53+.18*abs(j),j*3.6,-2.26,1.66,count=24)
            return poses
        for start in [[.9,1.53,2.18,3.57],[.78,2.,3.28,3.98,4.6],[6.71,7.37],
                      [],[],[1.03,1.67,2.3],[.55,3.97],[.53,1.2]][i]:
            burst(start,-4.2,1.52,.67,count=9)
        if i==1:
            burst(2.34,-4.09,-1.03,.94,2.,'wood',10)
            burst(2.73,.05,-2.08,.78)
            burst(6.61,.09,-1.94,.47,count=9)
        if i==2:
            for start in (.56,.91,1.26,1.58,1.9,2.26,5.21):
                burst(start,5.34,.15,.94,1.52,'steam',7)
        if i==3:
            burst(1.43,5.13,-1.86,.72)
            burst(4.41,.09,-1.94,.47,count=9)
        if i==4: burst(.87,2.3,-1.31,.68)
        if i==5:
            burst(6.07,-2.5,-2.6,1.71,count=28)
            burst(6.25,-2.8,-2.5,1.23)
            burst(7.24,-2.44,-2.31,.65)
        if i==6:
            burst(1.11,.27,-.87,.92,1.88,'mud')
            burst(7.02,.22,-2.08,1.47,count=25)
        if i==7:
            burst(1.5,-5.58,-.54,1.55)
            burst(1.65,0,0,1.6,.31,'wood',17)
            for j in (-1,0,1):
                burst(2.03+abs(j)*.19,j*3.6,-2.23,1.8,count=27)
                burst(2.29+abs(j)*.14,j*3.4,-2.33,1.11)
            burst(3.22,0,-2.32,.84)
        return poses

    def draw(self, frame, detail=False):
        ctx=self.ctx
        i=int(np.searchsorted(self.lengths,frame,side='right'))
        f=int(frame-(self.lengths[i-1] if i else 0))
        t=f/30
        cam=self.va[frame]
        sample=self.takes[i]['frames'][f]
        lens=self.ortho[frame]
        if detail:
            import inspection
            cam,lens=inspection.camera(i,t,sample['boat']['yaw'])
        vp=project(cam,lens,self.w/self.h)
        entries=self.rows[frame]
        direction=cam[:3,2]
        speed=[2.55,1.36,1.52,1.41,1.17,2.98,1.68,3.62][i]
        stop=[6.,2.35,1.25,.82,.78,5.54,6.61,1.51][i]
        flow=speed*(min(t,stop)+.42*(1-exp_safe(max(0,t-stop)*2.38)))
        impact=[50,2.75,1.25,1.51,.79,6.14,7.07,1.54][i]
        center=[(0,0),(.18,-1.62),(-5,1.27),(4.8,-1.68),(2.6,-.9),(-2.46,-2.7),(.21,-2.52),(0,0)][i]
        splash=1.-(t-impact) if 0<=t-impact<1. else 0.
        foam=(1.-soft((t-stop)/1.15))*.77
        batch=[]
        b=sample.get('boat',{})
        e=sample['P2']
        jet=e['throttle']*e['depth'] if e['state'] in ('hot','running','sputter') else 0
        if self.pilot:
            flow=b['x']*2.2
            foam=min(1,b['speed']/4)*.74
            if sample['hit']:
                since=t-sample['hit']['tick']/60
                impact=since-(.58 if i in (1,3) else 0)
                center=(-2.16,-2.58) if i==1 else (-5.96,0) if i==2 else (0,-2)
                splash=1-impact if 0<=impact<=1 else 0
                if i==3: jet=foam=0.
            else: splash=0.
        elif i==7 and t>=1.51:
            jet=0.
        heading=b.get('yaw',0)
        side=2.2*b.get('y',0)
        hub=(entries[self.ids['stage','screw']]@np.array([6.439,0,-.29,1.]))[:2]
        more=self.extra(i,t,flow,sample,detail)
        for k,draw,shad in self.objs:
            m=entries[k] if k>=0 else more[-k-1]
            if m is not None and m[3,3]:
                batch.append((np.ascontiguousarray(m.T,'f4'),draw,shad))
        ctx.enable(gl.DEPTH_TEST)
        self.map.use()
        self.map.clear(depth=1)
        mat(self.depth,'vp',self.lamp)
        for tr,dr,sh in batch:
            self.depth['model'].write(tr)
            sh.render()
        self.sh.use(0)
        self.mirror.use()
        self.mirror.clear(0,0,0,0,depth=1.)
        flip=np.diag([1.,1.,-1.,1.])
        flip[2,3]=-.15
        mat(self.surf,'vp',vp@flip)
        self.surf['camera'].value=tuple(direction)
        for tr,dr,sh in batch:
            self.surf['model'].write(tr)
            dr.render()
        self.buf.use()
        self.buf.clear(depth=1.)
        self.ref.use(1)
        mat(self.water,'invView',np.linalg.inv(vp))
        for name, val in (('sec',t),('flow',flow),('foam',foam),('splash',splash),('center',center)):
            self.water[name].value=val
        for name,val in [('side',side),('heading',heading),('hub',tuple(hub)),('jet',jet),
                         ('angle',heading-e['angle']*pi/360)]:
            self.water[name].value=val
        self.quad.render(vertices=3)
        mat(self.surf,'vp',vp)
        for tr,dr,sh in batch:
            self.surf['model'].write(tr)
            dr.render()
        ctx.copy_framebuffer(self.out,self.buf)
        return Image.frombytes('RGB',(self.w,self.h),self.out.read(components=3,alignment=1)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)


def exp_safe(x):
    return float(np.exp(-x))


def main():
    p=argparse.ArgumentParser()
    p.add_argument('folder',type=Path)
    p.add_argument('--refresh',action='store_true')
    p.add_argument('--frames',type=int,nargs='+')
    p.add_argument('--width',type=int,default=1600)
    arg=p.parse_args()
    start=time.time()
    film=Film(arg.folder,arg.width,arg.width*9//16)
    if not arg.frames:
        dest=arg.folder/'clean'
        dest.mkdir(exist_ok=True)
        for num in range(len(film.rows)):
            img=dest/('%04d.jpg'%num)
            if arg.refresh or not img.exists():
                film.draw(num).save(img,quality=97,subsampling=0)
            if num%60==0:
                print(num,round(time.time()-start,2),flush=True)
        return
    for num in arg.frames:
        film.draw(num).save(arg.folder/('r%04d.png'%num))
        print(num,round(time.time()-start,2),flush=True)


if __name__=='__main__':
    main()
