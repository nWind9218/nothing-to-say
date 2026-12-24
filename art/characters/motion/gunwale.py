"""Two open-water catches, in hull coordinates. No handle or auxiliary rig."""
from math import sin, cos, pi, atan2, radians, degrees
from mathutils import Matrix, Vector
import animate as a
import skiff

T = Matrix.Translation
def rz(theta):
    return Matrix.Rotation(theta, 4, 'Z')


def lip(x, front=False):
    # Front edit: the far edge of the small demonstration hull.
    # River edit: the outside of the actual gold capping plank.
    if front:
        u = abs(x)/5.81
        return Vector((x, .84*(1-.89*u**5)-.073, .27+(.66 if x<0 else .4)*u**4+.077))
    width, rise = skiff.profile(x)
    return Vector((x, -width+.073, .55+rise+.077))


def catch_times(stern):
    return (.80,.87) if stern else (.43,.49)


def outside(x):
    # Slide fingers to the outside of the same cap by the seat ends and
    # bindings. The hand still follows the tangent of the underlying plank.
    def zone(lo, hi):
        return a.between(x,lo-.115,lo)*(1-a.between(x,hi,hi+.115))
    return .092*zone(-.19,.705)+.132*zone(2.86,3.74)+.115*zone(4.69,5.28)


def placement(stern, climb, front=False, bow=False):
    # Put the two hands on opposite sides of the stern binding. Move one
    # hand at a time along the outside of the boat to get past the driver.
    if front:
        home, aft = (-.32,.65), (3.37,4.27)
    else:
        home, aft = (-.345,.84), (4.32,5.52)
    if bow:
        home = (-2.33, -1.145)
    pair = {}
    for j, side in enumerate('RL' if front else 'LR'):
        # A hand-off lands exactly on a 30 Hz key. Interpolation between
        # two consecutive keys then always has one stationary palm.
        phase = max(0.,min(6.,climb*30/8))
        local = phase-int(phase)
        reach = a.between(local, .5*j, .5*j+.5)
        travel = (int(phase)+reach)/6 if stern else 1.
        x = aft[j]+(home[j]-aft[j])*travel
        point = lip(x,front)
        if not front:
            point.y-=outside(x)
        tangent = lip(x+.002,front)-lip(x-.002,front)
        heading = atan2(tangent.y,tangent.x)
        tilt = atan2(tangent.z, (tangent.x**2+tangent.y**2)**.5)
        rot = (rz(heading) @ Matrix.Rotation(-tilt,4,'Y') @ rz(0 if front else pi)
               @ Matrix.Rotation(radians(18),4,'X'))
        if stern:
            point.z += .22*sin(pi*reach)**2
        pair[side] = point, rot.to_quaternion()
    return pair


def steer_root(p, rotation, delta):
    # Bake the root into Hips. The same code works in the ensemble Action
    # and in the rocking hull's local space, without a second parent.
    current = a.forward('NPC',p)['Hips']
    rest = a.rigs['NPC'].data.bones['Hips'].matrix_local
    local = rest.inverted() @ T(delta) @ rotation @ current
    p['bones']['Hips'] = local.translation, local.to_quaternion()
    p['offset'] = Vector()


def bow_hold(t, wind, on_boat=False):
    # Static equilibrium for the Blender study. With no hull around the
    # isolated rig, centre the two fixed hand targets in the preview.
    p, visible, props, _ = catch(False, 2+t%2, 0, front=True, bow_wind=wind)
    if not on_boat:
        steer_root(p, Matrix.Identity(4), Vector((1.7375+a.BASE['NPC'], -.77, 2.05)))
    return p, visible, props


def catch(stern, age, climb, front=False, wet=False, bow_wind=None):
    """Age is time since the shock. Climb is the FSM's accumulated timer."""
    lead, late = catch_times(stern)
    now = age
    bow = bow_wind is not None
    entering = a.between(age,0,late)
    cross = a.between(age,0,.41 if stern else .35)
    pull = a.between(climb,1.56,2.12)
    board = a.between(climb,2.22,2.79)
    sit = a.between(climb,2.50,3)
    c = climb
    p = a.sample('NPC','grip2' if stern else 'grip1',now)
    if entering < 1:
        p = a.mix(a.sample('NPC','sit',0),p,a.between(age,0,lead*.78))
    if stern:
        # A seated knee swings into the tapered hull. Let the shins trail
        # in the water as they do when Khoa is alongside the middle bench.
        floating = a.sample('NPC','grip1',now)
        for key in p['bones']:
            if key.startswith(('Thigh.', 'Shin.', 'Foot.')):
                loc,q = p['bones'][key]
                p['bones'][key] = loc,q.slerp(floating['bones'][key][1],a.between(age,.26,.65))
    if c>1.48:
        p = a.mix(p,a.sample('NPC','climb',c),a.between(c,1.48,2.63))
    if sit:
        p = a.mix(p,a.sample('NPC','sit',0),sit)
    p['wet'] = wet
    p['offset'] = Vector()
    held = entering*(1-board)
    # A quick glance at the nearest player, then a dip of the hat as he pulls up.
    phase = pi*now if bow else 3*now
    a.add(p,'Head', (-10+19*pull)*held, (10*sin(phase)+(-16 if stern else 17))*held, 4*sin(2*phase)*held)
    if c>0 and c<2.45:
        p['face'] = 'Gồng' if c>1.48 or sin(9*c)>.6 else 'Lo'
    if .095<age<lead:
        p['face'] = 'La'
    if age>=lead and age<late+.13:
        p['face']='Nhắm'
    if age>=late+.13 and c==0:
        p['face'] = 'Ngợp' if stern else 'Lo'
    if c>2.62:
        p['face']='Vui'
    # Feet trail underwater. Fold the knees before crossing the lip.
    a.kick(p,3*phase if bow else 10*now,8*held)
    tuck = a.pulse(c,1.77,2.28,2.73)
    for j, side in enumerate('LR'):
        a.add(p,'Thigh.'+side,(-26+12*j)*tuck)
        a.add(p,'Shin.'+side,22*tuck)
        b = 'Hand.'+side
        _, q = p['bones'][b]
        p['bones'][b] = Vector(),q
    pair = placement(stern,c,front,bow)
    middle = (pair['R'][0]+pair['L'][0])*.5
    # Follow the sheer line without bobbing in time with the reaching hand.
    middle.z = lip(middle.x,front).z
    strip = lip(pair['L'][0].x,front)-lip(pair['R'][0].x,front)
    yaw = atan2(strip.y,strip.x)
    if not front and yaw>0:
        yaw-=2*pi
    turn = (0 if front else radians(-31))
    rotation = rz(turn+(yaw-turn)*cross*(1-board))
    if bow:
        # Same air drag, visual gain and lift as play/tether.mjs. Rotate
        # about the shoulders before solving both hands against the trim.
        drag = .5*1.2*.7/70 * 6.5 * bow_wind**2
        tilt = atan2(drag, 9.8-.35*1.5*drag)
        rotation @= Matrix.Rotation(tilt,4,'X')
        a.add(p,'Head', -degrees(tilt)*.45)
        if bow_wind > 12:
            p['face'] = 'La'
    sideward = 1 if front else -1
    away = Vector((-sin(yaw),cos(yaw),0))
    if front:
        # Keep the front edit's wide grins visible to its fixed camera.
        away = Vector((0,1,0))
    beat = 2*phase if bow else 7*now
    bob = .067*sin(beat)+.025*sin(2*beat)
    dip = -.115*a.pulse(age,late-.11,late+.095,late+.34)
    traverse = a.between(c,0,.10)*(1-a.between(c,1.55,1.65)) if stern else 0.
    bob *= (1-.55*traverse)*(1-pull)
    strength = .13*sin(pi*c/.81)**2 if 0<c<1.62 and not stern else 0.
    shoulders = middle + away*(.726+.025*cos(2*phase if bow else 5*now)-.30*pull-.10*traverse)
    shoulders.z += .053+bob+dip+strength+.55*pull
    home = Vector((0,0,0)) if front else Vector((.03,0,.044))
    mats = a.forward('NPC',p)
    offset = (rotation @ ((mats['Arm.L'].translation+mats['Arm.R'].translation)*.5))
    delta = shoulders-offset
    if front:
        delta.x -= a.BASE['NPC']
    # Throw him clear of the bench first. Arc around the outside of the
    # driver on the way aft, never through his body or the motor.
    if age<late:
        delta.x = home.x+(delta.x-home.x)*a.between(age,0,late-.03)
        trail = .74*a.pulse(age,.14,.46,.78) if stern else .20*a.pulse(age,.12,.30,.48)
        delta.y = (delta.y+sideward*trail)*cross
        delta.z = home.z+(delta.z-home.z)*a.between(age,.32 if stern else .17,late)
        delta.z += .86*a.pulse(age,0,.166,.49 if stern else .396)
    if c>2.055:
        # Rise outside first, then vault. The soles must clear both the
        # gunwale and the seat pad before the body turns into the boat.
        delta = delta.lerp(home,board)
        delta.z += (1.49 if front else 1.35)*a.pulse(c,2.055,2.37,2.99)
    if not front:
        # Match the fore-facing knees of the other occupants at either end.
        delta.x -= .055*(a.pulse(age,0,.066,.18)+a.pulse(c,2.72,2.87,3.))
        align = (1-cross+board)*(-57)
        loc,q=p['bones']['Hips']
        p['bones']['Hips']=loc,a.rot(0,align,0)@q
        a.lean(p,0,0,-align)
    steer_root(p,rotation,delta)
    active,_=a.dress('NPC',p,a.forward('NPC',p))
    active.difference_update({'Nắm.R','Nắm.L','Xòe.R','Xòe.L','Mép mạn mẫu','Dây mẫu','Ghế mẫu'})
    for j,side in enumerate('RL' if front else 'LR'):
        contact = (lead,late)[j]
        release = 2.055+.095*j
        weight = a.between(age,contact-.25,contact)*(1-a.between(c,release,release+.31))
        hand = 'Hand.'+side
        target,orientation = pair[side]
        target=target.copy()
        if front: target.x-=a.BASE['NPC']
        if weight:
            m=a.forward('NPC',p)
            origin=m[hand].translation
            shoulder=m['Arm.'+side].translation
            reach = origin.lerp(target,weight)
            reach.z+=.20*sin(pi*weight)
            # The hand origin is inside the closed fist. Terminate the
            # sleeve and the bracelet at the wrist, outside the timber.
            cuff = (away*.11 if bow else away*.125+Vector((0,0,.042)))*weight
            v = reach+cuff-shoulder
            wrist = shoulder+v.normalized()*min(.902,v.length)
            pole = rotation.to_3x3()@Vector((1.25 if side=='L' else -1.25,.93,-.25))
            a.solve_arm('NPC',p,side,wrist,pole)
            m=a.forward('NPC',p)
            rest = a.rigs['NPC'].data.bones[hand].matrix_local.to_quaternion()
            loc,q = p['bones'][hand]
            local = q @ m[hand].to_quaternion().inverted() @ orientation @ rest
            loc -= m['Forearm.'+side].to_quaternion().inverted() @ cuff
            p['bones'][hand] = loc,q.slerp(local,weight)
        closed = age>=contact-.035 and c<release+.038
        active.add(('Nắm.' if closed else 'Xòe.')+side)
    return p,active,{},a.forward('NPC',p)
