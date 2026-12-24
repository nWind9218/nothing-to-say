"""Build an editable 360° on-water take and export the same transforms for filming."""
import bpy
from pathlib import Path
import gzip
import json
import sys
from math import sin, cos, radians, pi, exp
from mathutils import Vector, Matrix, Quaternion
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import animate as a
import gunwale
import skiff
from stage import paint

ROOT = Path(__file__).resolve().parents[1]
WORK = Path(sys.argv[sys.argv.index('--')+1]).resolve()
SRC = json.loads((WORK/'takes.json').read_text(encoding='utf-8'))
RATE = 30
ROLES = a.ROLES
T = Matrix.Translation
Z = Vector((0,0,1))
I = Matrix.Identity(4)


def spin(degrees, axis='Z'):
    return Matrix.Rotation(radians(degrees), 4, axis)


def at(matrix, center):
    return T(center) @ matrix @ T(-Vector(center))


def deck(i, t):
    # Rigid parts are animated from the same root. Secondary movement of the
    # spine is additive and never sent back into the boat or the FSM.
    hit = [10,139/60,1.25,44/60,44/60,37/60,10,1.5][i]
    u = max(0,t-hit)
    kick = sin(u*16)*exp(-3.4*u)
    root = T((0,0,.047*sin(4*t)+.127*kick)) @ spin(1.4*sin(t*2.6)+9*kick,'X') @ spin(1.15*cos(t*3.1)+3*kick,'Y')
    bow = stern = root
    stone = T((0,0,-6))
    if i in (1,2,7):
        offset = (-6.83 if i != 2 else -5.68)-max(0,hit-t)*4.8
        stone = T((offset, -.39 if i!=2 else 1.38,-.09))
        if i != 7:
            stone = T((0, min(4,u*2.6), -max(0,u-1.05)*1.4)) @ stone
    if i == 7:
        apart = a.between(u,0,1.25)
        sink = a.between(u,.73,4.2)
        bow = (T((-.76*apart,.88*apart,-.68*sink)) @
               at(spin(-17*apart+3*kick,'Y')@spin(-14*apart),(-2.4,0,0)) @ root)
        stern = (T((1.4*apart,-.55*apart,-.92*sink)) @
                 at(spin(14*apart-4*kick,'Y')@spin(12*apart),(2.4,0,0)) @ root)
    return dict(bow=bow, stern=stern, motor=stern, rock=stone)


def camera_pose(i, t, duration):
    # Azimuth, elevation, frame width and point of interest, all in boat space.
    q = t/duration
    if i == 0:
        yaw = -23+360*t/(duration-1/RATE)
        elev = 21+10*sin(2*pi*q)**2
        width, x = 15.56+6.23*sin(radians(yaw))**2, 0
    elif i == 1:
        yaw, elev, width, x = -23+31*q, 15+8*q, 15.25-.76*q, -.3
        if 3.03 <= t < 4.97:
            yaw,elev,width,x=-164+6*(t-3.03),14,10.61,-3.36
    elif i == 2:
        close = 1. if 1.9 <= t < 6.13 else 0.
        yaw, elev, width, x = -17+24*q, 16+4*q, 15.1-5.51*close, 3.1*close
    elif i == 3:
        yaw, elev, width, x = 25-35*q, 19, 13.8, .67
    elif i == 4:
        close = 1. if 1.06 <= t < 3.17 else 0.
        yaw, elev, width, x = -9+12*q, 15, 14.16-4.57*close, 3.05*close
    elif i == 5:
        yaw, elev, width, x = 29+19*sin(q*pi), 19+4*q, 16.38, -.64
    elif i == 6:
        yaw, elev, width, x = -16+23*q, 14.5, 14.58-.39*sin(q*pi), -.17
    else:
        yaw, elev, width, x = -18+32*q, 17+18*a.between(t,1.42,5.8), 15.38+2.2*a.between(t,1,3.65), 0
    target = Vector((x,0,1.81 if i != 7 else 1.64-1.23*a.between(t,1.6,4)))
    if i==1 and 3.03<=t<4.97:
        target.z=1.6
    if i==1 and 4.32<=t<6.67:
        yaw,elev,width=169+7*(t-4.32),28,6.36
        target=Vector((.24,-1.31,1.17+.5*a.between(t,6.25,6.67)))
    if i==3 and 1.52<=t<4.59:
        # Follow his hands past the tiller without crossing the camera axis.
        wide=a.between(t,2.43,3.10)
        turn=a.between(t,3.44,4.42)
        yaw=96+5*min(t-1.52,1.)-16*wide+17*turn
        elev,width=38+6*min(t-1.52,1.)+12*wide-6*turn,5.78+2.86*wide
        track=a.clamp((t-2.55)/1.70)
        target=Vector((5.06-4.82*track,-1.08,1.04-.10*wide))
    y, e = radians(yaw), radians(elev)
    view = Vector((sin(y)*cos(e),-cos(y)*cos(e),sin(e)))
    return T(target+22*view) @ (-view).to_track_quat('-Z','Y').to_matrix().to_4x4(), width


def performance(i,t,role,s,previous):
    event = s[role]
    name = event['clip'].split('.')[1]
    p = a.sample(role,name,event['time'])
    if role=='P1' and name=='reverse':
        # Reverse the sweep on the same side. Crossing the deck with a
        # submerged blade would take it through the hull.
        p = a.sample(role,'row',.4-min(.4,event['time']))
        p['face']='Nheo'
    if role=='P1' and name=='push':
        p['turn']=0
    overlays = event.get('overlays',[])
    for layer in overlays:
        layer_pose = a.sample(role, layer['clip'].split('.')[1], layer['time'])
        mask = ('Arm.', 'Forearm.', 'Hand.') if layer['mask']=='arms' else ('Thigh.', 'Shin.', 'Foot.')
        for b, value in layer_pose['bones'].items():
            if b.startswith(mask):
                p['bones'][b] = value
        if layer['clip']=='P2.pull' and layer['time'] < .19:
            p['style'] = layer_pose['style']
            p['face'] = 'Thở phào'
    # Changing throttle can swap the arm animation while the torso keeps turning.
    key = (name, tuple(layer['clip'] for layer in overlays))
    if previous.get('key') != key:
        previous['key'] = key
        previous['from'] = previous.get('last')
        previous['start'] = t
    if previous['from'] and event['blend'] > t-previous['start']:
        # Do not mutate the stored outgoing pose while blending.
        src = previous['from']
        old = dict(src, bones=src['bones'].copy(), offset=src['offset'].copy())
        p = a.mix(old,p,a.smooth((t-previous['start'])/event['blend']))
    previous['last'] = dict(p, bones=p['bones'].copy(),offset=p['offset'].copy())
    if role == 'NPC' and s[role]['stain']:
        p['wet'] = True
    return p


def grasp(role,pose,side,target,hint=None):
    m=a.forward(role,pose)
    p,e,w = [m[b+'.'+side].translation for b in ('Arm','Forearm','Hand')]
    span = (p-e).length+(e-w).length
    d=target-p
    a.solve_arm(role,pose,side,p+d.normalized()*min(span+.032,d.length),hint)


def tuck_shoes(role,p,root,boat,amount,turns):
    # Turn the actual thigh and shin, keeping rigid limb lengths intact.
    m = a.forward(role,p)
    for side,dy in turns.items():
        pivot = ('Thigh.' if role=='P1' else 'Shin.')+side
        base = m[pivot]
        end = m['Foot.'+side]
        v = end.translation-base.translation
        delta = root.to_3x3().inverted() @ boat.to_3x3() @ Vector((0,dy*amount,0))
        turn = v.rotation_difference(v+delta)
        q = base.to_quaternion()
        pos,rot = p['bones'][pivot]
        p['bones'][pivot] = pos,rot @ q.inverted() @ turn @ q
        # Restore sole pitch so only the knee angle changes.
        q = end.to_quaternion()
        pos,rot = p['bones']['Foot.'+side]
        p['bones']['Foot.'+side] = pos,rot @ q.inverted() @ turn.inverted() @ q


def stage_roles(i, t, s, previous, craft):
    poses = {r: performance(i,t,r,s,previous[r]) for r in ROLES}
    seats = {'P1':(-3.36,0,.112), 'NPC':(.03,0,.044), 'P2':(3.145,0,-.29)}
    turn = {'P1':-51.,'NPC':-31.,'P2':-38.}
    pilot='boat' in s
    if pilot:
        turn={'P1':-74., 'NPC':-81., 'P2':-82.}
    elif i == 0:
        # Front and rear paddlers face downstream in the orbit.
        turn = {'P1':-72.,'NPC':-56.,'P2':-68.}
    p = poses['NPC']
    grip = s['NPC']['clip']
    scale = {r: 1. for r in ROLES}
    if i in (4,5):
        start = (37 if i==5 else 44)/60
        climb = s['NPC']['climb']
        weight = a.between(t,start,start+.31)*(1-a.between(climb,.15,2.90))
        if s['NPC']['state'] not in ('climb','grip','fall'):
            weight=0
        if i==4:
            seats['P2']=(3.145+.365*weight,.216*weight,-.28+.032*weight)
            turn['P2'] += 38*weight
            turn['NPC'] += 87*weight
            seats['NPC']=(.03+2.052*weight,.082*weight,.035-.154*weight)
            a.add(p,'Head', 8*weight, -42*weight, 5*weight)
            a.lean(poses['P2'],0,11*weight)
            if t>start and t<3.13:
                a.add(poses['P2'],'Arm.R',-31*weight,0,-38*weight)
                a.add(poses['P2'],'Forearm.R',11*weight)
            a.add(poses['P2'],'Thigh.R',-6,0,27*weight)
            a.add(poses['P2'],'Shin.L',6*weight)
        if i==5:
            # Mirror the grip to let the wind blow him toward the stern.
            # Pin before applying the mirror, including the full transition.
            w = weight
            scale['NPC'] = -1.
            turn['NPC'] = -8
            r = a.forward('NPC',p)['Hand.R'].translation + p['offset']
            aim = Vector((-5.22,-2.22,3.13))
            anchor = aim-spin(-8).to_3x3()@Vector((-r.x,r.y,r.z))
            seats['NPC'] = Vector((.18,0,.035)).lerp(anchor,w)
            if w >= .97 and not s['NPC']['terminal']:
                p['style']=71
                if grip == 'NPC.grip5':
                    p['face']='La'
    if pilot and s['NPC']['terminal'] and i!=7:
        u=s['NPC']['time']
        # The bow stops. The unrestrained passenger keeps moving forward.
        # Arc sideways past the gunwale before going underwater.
        x,y,z=seats['NPC']
        roll=a.between(u,0,.51)
        turn['NPC']=-81+88*roll
        seats['NPC']=(x-2.18*roll,-1.69*a.between(u,0,.34),.12+.23*sin(pi*roll))
        for r in ('P1','P2'):
            a.add(poses[r],'Head',15*roll,(-59 if r=='P1' else 34)*roll)
    if i in (5,6,7) and s['NPC']['terminal']:
        u = s['NPC']['time']
        if i == 5:
            seats['NPC']=Vector((-4.96,-2.1,.18)).lerp(Vector((-2.46,-1.83,-.15)),a.between(u,0,.64))
        else:
            seats['NPC']=(.2,-1.65*a.between(u,0,.28),-.14)
        for r in ('P1','P2'):
            a.add(poses[r],'Head', 15*a.between(u,.15,.55), 24 if r=='P1' else -17)
    if i==2:
        pull = a.between(t,2.89,3.22)*(1-a.between(t,5.22,5.58))
        seats['P2']=(3.145,0,-.28+.38*pull)
        turn['P2'] += 44*pull
    if i==7:
        u = t-1.5
        lift = a.pulse(u,.03,.35,.72)
        splash = a.between(u,.29,1.02)
        for role,d in [('P1',-1),('P2',1)]:
            seats[role]=(d*(3.2+.57*splash),-2.33*splash,
                         .78*lift-(2.31 if d<0 else 2.56)*splash+.065*sin(4*u)*splash)
            a.add(poses[role],'Hips', -8*lift, 0,d*35*lift)
            if u>.71:
                for side,sign in [('R',1),('L',-1)]:
                    a.add(poses[role],'Arm.'+side,19*sin(u*5+sign),0,sign*28*cos(5*u+sign))
                a.add(poses[role],'Head',-5,20*d*sin(3*u))
            if u>.41:
                poses[role]['style']=111
                poses[role]['face']='La' if d<0 else 'Sững'
    # Align the legs with the axis of travel independently of the upper
    # body's acting angle. Shins must clear the leading edge of the seats.
    for r in ROLES:
        seated = 1.
        if r == 'NPC' and i in (4,5):
            seated = 1-weight
        if r == 'NPC' and i == 4:
            seated += .78*weight
        if r == 'P2' and i == 4:
            seated = 1-weight
        if r == 'P2' and i == 2:
            seated = 1-pull
        if s['NPC']['terminal'] and r=='NPC':
            seated = 0
        delta = (-88-turn[r])*seated
        loc, q = poses[r]['bones']['Hips']
        poses[r]['bones']['Hips'] = loc, a.rot(0, delta, 0) @ q
        a.lean(poses[r],0,0,-delta)
    if i in (5,7) and t > 1:
        a.add(poses['P1'],'Head',6,-12)
    if s['P1']['clip'] in ('P1.miss','P1.push'):
        a.shift(poses['P1'],z=.14*sin(pi*min(1,s['P1']['time']/.4)))
    plant = 0.
    if pilot and s['rock'] and i==0 and s['P1']['clip'] in ('P1.raise','P1.brace','P1.break'):
        plant=a.between(t,1.74,2.16)
        a.lean(poses['P1'],13*plant,0)
    output={}
    for role in ('P1','P2','NPC'):
        p=poses[role]
        hull = craft['bow' if role=='P1' else 'stern']
        if role=='NPC' and i in (1,3) and s[role]['state'] in ('grip','climb'):
            start=(139 if i==1 else 44)/60
            p,visible,props,m=gunwale.catch(i==3,t-start,s[role]['climb'],wet=s[role]['stain'])
            output[role]=p,visible,props,hull,m
            continue
        if s['NPC']['terminal'] and (role=='NPC' or i==7 and t>1.85):
            hull = I
        mat = hull @ T(seats[role]) @ spin(turn[role]) @ Matrix.Diagonal((scale[role],1,1,1))
        if role=='P1' and (i!=7 or t<1.81):
            tuck_shoes(role,p,mat,hull,1.,{'L':.219,'R':-.238})
        if role=='P2' and i==4:
            tuck_shoes(role,p,mat,hull,weight,{'L':.224})
        if role=='NPC' and i==4 and grip=='NPC.grip3' and t>1.02:
            leg = output['P2']
            knee, foot = [mat.inverted() @ leg[3] @ leg[4][b].translation for b in ('Shin.R','Foot.R')]
            for side, factor, dx in [('R', .26, -.145),('L',.47,.048)]:
                grasp(role,p,side,knee.lerp(foot,factor)+Vector((dx,-.17,0))-p['offset'])
        if role=='P1' and s[role]['clip']=='P1.paddle':
            phase = s[role]['time']/.6
            reach = a.pulse(phase,.02,.51,.91)
            p['offset'] += spin(-turn[role]).to_3x3() @ Vector((0,.013*reach,-.241*reach))
            a.lean(p,24*reach,-26*reach)
            wrist = a.forward(role,p)['Hand.R'].translation
            dest = mat.inverted() @ craft['bow'] @ Vector((-4.42+1.49*phase,1.41,.172))
            grasp(role,p,'R',wrist.lerp(dest-p['offset'],reach))
        m = a.place(role,p)
        if role=='P1' and plant:
            station=mat.inverted()@craft['bow']
            center=Vector((-4.185,-.05,2.143))
            axis=Vector((2.153,-.42,1.46)).normalized()
            for side,d in [('R',-.34),('L',.27)]:
                origin=m['Hand.'+side].translation
                grasp(role,p,side,origin.lerp(station@(center+axis*d),plant))
            m=a.forward(role,p)
        visible, props = a.dress(role,p,m)
        visible.discard('Ghế mẫu')
        if role=='P1' and s[role]['clip'] in ('P1.row','P1.reverse') and 'Chèo mẫu' in props:
            pos,q,sc=props['Chèo mẫu']
            age=s[role]['time']
            reverse=s[role]['clip']=='P1.reverse'
            stroke=.25*a.pulse(age,0,.16 if reverse else .24,.4)
            if pilot:
                # Square the blade for lateral strokes, feather on recovery.
                reach=a.between(age,.025,.128)*(1-a.between(age,.294,.394))
                stroke+=.225*reach
                q=q@Quaternion((0,0,1),radians(67*reach if not reverse else -7*reach))
            center=pos-q@Vector((0,0,stroke))
            props['Chèo mẫu']=center,q,sc
            # The upper cap is at local z=.861. Keep the whole palm below it
            # when feeding more shaft into the water on the power stroke.
            axis=q@Z
            height=axis.dot(m['Hand.L'].translation-center)
            if height>.735:
                a.solve_arm(role,p,'L',center+axis*.735)
                m=a.forward(role,p)
        if plant and role=='P1' and 'Chèo mẫu' in props:
            pos,q,sc=props['Chèo mẫu']
            props['Chèo mẫu']=pos-q@Vector((0,0,.248*plant)),q,sc
        # The throttle is a rigid handle on the end of a hinged control arm.
        # Pivot and steering angle are inputs, not inferred from moving hands.
        if role=='P2':
            hold='Tay ga mẫu' in visible and (i!=7 or t<=1.50)
            visible.add('Tay ga mẫu')
            e=s['P2']
            hinge=Vector((3.26,-.82,1.54+.20*(1-e['depth'])))
            if i==4:
                hinge+=Vector((.805,.06,.21))*weight
            axis=spin(-e['angle'])
            handle=axis@Vector((.39,0,0))
            turnback=mat.inverted()@craft['motor']
            grip_point=turnback@(hinge-handle)
            # At this point place() has already folded the root offset into the hips.
            if hold:
                shoulder=m['Arm.L'].translation
                forearm=m['Forearm.L'].translation
                span=(shoulder-forearm).length+(forearm-m['Hand.L'].translation).length
                if (grip_point-shoulder).length>span:
                    grip_point=shoulder+(grip_point-shoulder).normalized()*span
                # An outward elbow pole prevents a flip as the hands cross
                # the shoulder line in a steering or throttle transition.
                a.solve_arm(role,p,'L',grip_point,Vector((.65,.85,-.52)))
            if hold and e['clip'] not in ('P2.panic','P2.sputter','P2.stall','P2.restart'):
                rest=Vector((2.58,.36,1.38))
                if i==4:
                    rest=rest.lerp(Vector((3.015,-.645,1.84)),weight)
                grasp(role,p,'R',turnback@rest,Vector((-.65,.85,-.52)))
            m=a.forward(role,p)
            props['Tay ga mẫu']=grip_point,(turnback@axis).to_quaternion(),1.
        if 'Giật máy mẫu' in props:
            hand = m['Hand.R'].translation
            line = hand - mat.inverted() @ craft['motor'] @ Vector((4.48,0,1.29))
            props['Giật máy mẫu']=(hand,line.to_track_quat('Z','Y'),line.length/1.89)
        if 'Dây mẫu' in props:
            grip_point = m['Hand.R'].translation
            up = mat.inverted() @ craft['bow'] @ Vector((-5.22,-2.22,4.76)) - grip_point
            props['Dây mẫu'] = grip_point,up.to_track_quat('Z','Y'),up.length/.923
        if role=='P1' and i==7 and t>1.75:
            # After release the oar arcs outwards and lands alongside the bow.
            u=t-1.75
            k=a.between(u,0,.59)
            local=mat.inverted()
            if 'release' not in previous[role]:
                pos,q,_=props['Chèo mẫu']
                previous[role]['release']=(mat@pos,mat.to_quaternion()@q)
            start,orientation=previous[role]['release']
            drift=Vector((-2.58+.86*k,1.93+1.14*k+.29*u,.045+.042*sin(6*u)))
            dest=Vector((1,.21,.018*cos(4*u))).to_track_quat('Z','Y')
            pos=start.lerp(drift,k)+Vector((0,.44*sin(pi*k),.49*sin(pi*k)))
            props['Chèo mẫu']=local@pos,local.to_quaternion()@orientation.slerp(dest,k),1.
            visible.add('Chèo mẫu')
        output[role]=p,visible,props,mat,m
    return output


# Additional articulated fittings use the same transforms in the edit and capture.
FITTINGS = ('mast', 'boom', 'link', 'joint')


def fittings(i, craft, actors, engine, phase, pilot=False):
    for name in FITTINGS:
        craft[name]=T((0,0,-12))
    def beam(name, p, q):
        diff = q-p
        craft[name]=Matrix.LocRotScale(p,diff.to_track_quat('Z','Y'),Vector((1,1,diff.length)))
    if i==5:
        mast = [craft['bow']@Vector(v) for v in [(-5.22,0,.85),(-5.22,0,4.76),(-5.22,-2.22,4.76)]]
        beam('mast',*mast[:2])
        beam('boom',*mast[1:])
    _,vis,props,world,_=actors['P2']
    if 'Tay ga mẫu' in vis:
        loc,q,_=props['Tay ga mẫu']
        pivot=world@(loc+q@Vector((.39,0,0)))
        beam('link',pivot,craft['motor']@Vector((4.85,-.39,1.25)))
        craft['joint']=T(pivot)
    d=engine['depth']
    # The shaft hinge moves a little faster on first contact with the water.
    tilt=-50*(1-d)+(16*d*(1-d) if pilot else 0.)
    craft['shaft']=craft['motor']@at(spin(-engine['angle']*.5)@spin(tilt,'Y'),(6.181,0,1.2))
    craft['screw']=craft['shaft']@at(Matrix.Rotation(phase,4,'X'),(6.439,0,-.29))


def keys(obj, action, channel, frames, matrices):
    obj.rotation_mode='QUATERNION'
    values=[m.decompose() for m in matrices]
    a.transform_keys(channel,'',frames,[(p,q) for p,q,_ in values])
    for i in range(3):
        a.add_curve(channel,'scale',i,frames,[sc[i] for _,_,sc in values])


def bake_river(scene, rows, cameras, widths, sections):
    boat=skiff.build()
    scene.render.fps = RATE
    scene.render.resolution_x=1600
    scene.render.resolution_y=900
    if '--drive' in sys.argv:
        scene.render.resolution_x=900
        scene.render.resolution_y=1080
    scene.render.resolution_percentage=100
    scene.render.engine='BLENDER_EEVEE'
    scene.eevee.taa_render_samples=8
    scene.frame_end=len(rows)
    scene.name='Thử máy • 4 lượt' if '--drive' in sys.argv else 'Xuồng máy • 8 tình huống'
    frames=list(range(len(rows)))
    scene.render.fps_base=1
    scene.sync_mode='FRAME_DROP'
    water=bpy.data.objects['Phông đất nung']
    water.data.materials[0]=paint('44c6b3')
    water.location.z=-.085
    for name in sections[0]:
        obj=bpy.data.objects.new('Phần • '+name,None)
        boat.objects.link(obj)
        obj.empty_display_size=.14
        for m in list(boat.objects):
            if m.get('part') == name:
                m.parent=obj
        act,strip=a.new_action('Sông • '+name,len(rows)/RATE)
        keys(obj,act,a.slot(act,strip,obj,True),frames,[s[name] for s in sections])
    for r in ROLES:
        body=[v[r][:3] for v in rows]
        act=a.bake(r,r+(' • 4 lượt thử' if '--drive' in sys.argv else ' • 8 tình huống'),len(rows)/RATE,frames,body,assign=True)
        keys(a.rigs[r],act,act.layers[0].strips[0].channelbags[0],frames,[v[r][3] for v in rows])
    cam=scene.camera
    cam.animation_data_clear()
    cam.data.animation_data_clear()
    act,strip=a.new_action('Máy quay • Vòng sông',len(rows)/RATE)
    keys(cam,act,a.slot(act,strip,cam,True),frames,cameras)
    a.add_curve(a.slot(act,strip,cam.data,True),'ortho_scale',0,frames,widths)
    if '--drive' in sys.argv:
        import inspection
        close=bpy.data.objects.new('Cận cảnh • máy và mái chèo',cam.data.copy())
        close.data.animation_data_clear()
        scene.collection.objects.link(close)
        close.data.display_size=.3
        scene['Cận cảnh']='Đặt khung 1020 × 594, chọn máy quay Cận cảnh để xem như ô bên phải trong phim.'
        track=[inspection.camera(i,f/RATE,s['boat']['yaw'])
               for i,shot in enumerate(SRC['shots']) for f,s in enumerate(shot['frames'])]
        act,strip=a.new_action('Máy quay • Cận cảnh',len(rows)/RATE)
        keys(close,act,a.slot(act,strip,close,True),frames,[Matrix(m) for m,_ in track])
        a.add_curve(a.slot(act,strip,close.data,True),'ortho_scale',0,frames,[w for _,w in track])
    scene.frame_set(1)
    dest=ROOT/('Thu-may.blend' if '--drive' in sys.argv else 'River-360.blend')
    bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)


def pilot_camera(i,state,t):
    b=state['boat']
    hit=state['hit']
    u=0 if not hit else t-hit['tick']/60
    if i==3:
        section=deck(7,u+1.5 if hit else 0.)
    else:
        section=deck(0,t)
    # In the tracking space, world -X is forward and -Y is to port.
    # Lateral motion and forward travel are also used by the water / banks.
    yaw=spin(b['yaw']*180/pi)
    heel=-4.2*b['lateral']
    attitude=yaw@spin(heel,'X')@spin(1.95*b['thrust']/2500+4*sin(14*u)*exp(-4*u),'Y')
    for key in ('bow','stern','motor'):
        section[key]=attitude@section[key]
    if state['rock']:
        section['rock']=T(((b['x']-state['rock']['x'])*2.2,b['y']*2.2,-.12))
    back=1.25 if i==3 else 0
    target=Vector((-.08+.71*back,0,1.24))
    angle=radians(52+5*back)
    view=Vector((cos(angle),0,sin(angle)))
    camera=T(target+22*view)@(-view).to_track_quat('-Z','Y').to_matrix().to_4x4()
    return camera,13.44+2.1*back,section


def motion_capture():
    scene=bpy.context.scene
    a.setup(scene)
    with gzip.open(ROOT/'play'/'trio.bin.gz','rb') as stream:
        header=json.loads(stream.read(int.from_bytes(stream.read(4),'little')))
    ids=list(dict.fromkeys((m['role'],m['track']) for m in header['meshes']))
    rests={r:{b.name:b.matrix_local.inverted() for b in a.rigs[r].data.bones} for r in ROLES}
    total=sum(len(s['frames']) for s in SRC['shots'])
    data=np.zeros((total,len(ids),4,4),dtype=np.float32)
    rows,sections,cameras,widths=[],[],[],[]
    for i,shot in enumerate(SRC['shots']):
        before={r:{} for r in ROLES}
        scene.timeline_markers.new(shot['name'],frame=1+len(rows))
        phase=0.
        for f,state in enumerate(shot['frames']):
            t=f/RATE
            if '--drive' in sys.argv:
                cam,width,boat=pilot_camera(i,state,t)
                scene_id=7 if i==3 else 0
                edit_t=t-shot['hit']['tick']/60+1.5 if i==3 else t
                actors=stage_roles(scene_id,edit_t,state,before,boat)
            else:
                cam,width=camera_pose(i,t,shot['seconds'])
                boat=deck(i,t)
                actors=stage_roles(i,t,state,before,boat)
            engine=state['P2']
            if engine['state'] not in ('dead','pulling','restart') and not (i==7 and t>1.5):
                phase+=2*pi*(.42+3.18*engine['throttle'])/RATE
            if '--drive' in sys.argv:
                phase=state['boat']['phase']
            fittings(0 if '--drive' in sys.argv else i,boat,actors,engine,phase,'--drive' in sys.argv)
            for j,(role,track) in enumerate(ids):
                if role=='stage':
                    matrix=boat[track]
                else:
                    _,visible,props,root,pose=actors[role]
                    bone,sep,name=track.partition('|')
                    if sep and name not in visible:
                        continue
                    if bone=='prop':
                        pos,q,z=props.get(name,(Vector(),Quaternion(),1.))
                        local=Matrix.LocRotScale(pos,q,Vector((1,1,z)))
                    else:
                        local=pose[bone] @ rests[role][bone]
                    matrix=root@local
                data[len(rows),j]=matrix
            rows.append(actors)
            sections.append(boat)
            cameras.append(cam)
            widths.append(width)
        print('Take',i+1,'frames',len(rows),flush=True)
    np.savez(WORK/'river.npz',ids=np.array(ids),data=data,cameras=np.asarray(cameras),widths=widths)
    if '--test' not in sys.argv:
        bake_river(scene,rows,cameras,widths,sections)


if __name__=='__main__':
    motion_capture()
