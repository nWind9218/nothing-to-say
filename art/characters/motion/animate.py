"""Build individual multi-slot Blender Actions and the ensemble edit from Trio.blend.

The original samples are just poses. Sample them first, then work entirely in
bone-local coordinates. The same sampler drives the edit and the clip library.
"""
import bpy
from math import cos, sin, pi, exp, radians, degrees, atan2
from mathutils import Vector, Quaternion, Matrix

FPS = 60
TAU = 2 * pi
ROLES = ('P1', 'NPC', 'P2')
BASE = {'P1': -3.08, 'NPC': .20, 'P2': 3.20}
# Seconds. A negative entry denotes a repeating clip with a closing key.
LENGTH = {
    'P1': dict(idle=-2, row=.4, reverse=.4, raise_=.15, brace=-2, lower=.15,
               push=.4, miss=.4, break_=.5, broken=-2, paddle=.6, replace=1.5,
               impact=.6, stranded=1, startle=.6),
    'NPC': dict(sit=-2, sway=-2, splash=1, grip1=-2, grip2=-2, grip3=-2,
                grip4=-2, grip5=-2, climb=3, fall=2, mood1=-2, mood2=-2,
                mood3=-2, mood4=-2, mood5=-2, quit=1.5),
    'P2': dict(idle=-2, dip=.25, lift=.25, drive=-2, throttle=2, ease=5,
               steerL=.5, steerR=.5, hot=-2, sputter=1, stall=.5, dead=-2,
               ready=-2, pull=.3, weakPull=.3, restart=.3, tuck=1, panic=.6)
}
for keyword in ('raise', 'break'):
    LENGTH['P1'][keyword] = LENGTH['P1'].pop(keyword + '_')


def clamp(x):
    return min(1., max(0., x))


def smooth(x):
    x = clamp(x)
    return x*x*(3-2*x)


def between(t, lo, hi):
    return smooth((t-lo)/(hi-lo))


def pulse(t, a, b, c):
    return between(t, a, b) * (1 - between(t, b, c))


def rot(x=0, y=0, z=0):
    # Radians about rest-bone local axes. Local Y follows the limb.
    return (Quaternion((1, 0, 0), radians(x)) @ Quaternion((0, 1, 0), radians(y))
            @ Quaternion((0, 0, 1), radians(z)))


def pose_data(role, bones, style):
    return dict(role=role, bones=bones, style=style, face=None, offset=Vector(), wet=False, turn=0.)


def add(pose, name, x=0, y=0, z=0):
    p, q = pose['bones'][name]
    pose['bones'][name] = p, q @ rot(x, y, z)


def mix(pose, other, weight):
    w = clamp(weight)
    for name, (p, q) in pose['bones'].items():
        pt, qt = other['bones'][name]
        pose['bones'][name] = p.lerp(pt, w), q.slerp(qt, w)
    pose['offset'] = pose['offset'].lerp(other['offset'], w)
    pose['turn'] = pose['turn']*(1-w)+other['turn']*w
    if w >= .5:
        pose['face'], pose['style'], pose['wet'] = other['face'], other['style'], other['wet']
    return pose


def shift(pose, x=0, y=0, z=0):
    pose['offset'] += Vector((x, y, z))


def lean(pose, pitch=0, roll=0, twist=0):
    for i in range(1, 6):
        add(pose, 'Spine.'+str(i), pitch/5, twist/5, -roll/5)


def align_knee(bones, side):
    # Khoa's two leg segments have equal length and share local +Y.
    # Keep the authored hip-to-ankle vector, but put the knee in front.
    thigh, shin = 'Thigh.'+side, 'Shin.'+side
    hip_pos, hip_q = bones[thigh]
    knee_pos, knee_q = bones[shin]
    axis = Vector((0, 1, 0))
    calf = knee_q @ axis
    bend = degrees(axis.angle(calf))
    reach = hip_q @ (axis + calf)
    bones[thigh] = hip_pos, axis.rotation_difference(reach) @ rot(-bend/2)
    bones[shin] = knee_pos, rot(bend)


def kick(pose, phase, amount):
    for side, sign in (('.R', 1), ('.L', -1)):
        add(pose, 'Thigh'+side, amount*sign*sin(phase), 0, amount*.27*sign*cos(phase))
        swing = amount*1.43
        bias = 0.
        if pose['role'] == 'NPC':
            # Keep a soft knee at full reach. Shift the sine's centre and
            # shrink its radius equally to preserve peak flexion and timing.
            calf = pose['bones']['Shin'+side][1] @ Vector((0, 1, 0))
            bend = degrees(atan2(calf.z, calf.y))
            bias = min(swing, max(0., (7 + swing - bend)/2))
        stroke = bias + (swing-bias)*sign*sin(phase-1)
        add(pose, 'Shin'+side, stroke, 0, amount*.18*cos(phase))
        add(pose, 'Foot'+side, amount*.61*sign*sin(phase-1.6))


def read_poses(scene, rig):
    poses, clothing, anchors = {}, {}, {}
    for frame in range(11, 112, 10):
        scene.frame_set(frame)
        poses[frame] = {b.name: (b.location.copy(), b.rotation_quaternion.copy())
                        for b in rig.pose.bones}
        clothing[frame] = {o.name.split(' · ', 1)[1] for o in rig.children
                           if o.animation_data and not o.hide_render}
        anchors[frame] = {b.name: b.head.copy() for b in rig.pose.bones}
    return poses, clothing, anchors


def source(role, frame):
    return pose_data(role, samples[role][0][frame].copy(), frame)


def sequence(role, u, *beats):
    # Each pair is a time and the number of a reference pose in Trio.
    previous, a = beats[0]
    for end, b in beats[1:]:
        if u <= end:
            return mix(source(role, a), source(role, b), between(u, previous, end))
        a, previous = b, end
    return source(role, a)


def bow(name, u):
    def get(f):
        return source('P1', f)
    def seq(*beats):
        return sequence('P1', u, *beats)
    wave, breath = sin(TAU*u), cos(TAU*u)
    if name in ('idle', 'brace', 'broken'):
        p = get({'idle': 11, 'brace': 31, 'broken': 51}[name])
        lean(p, 2*wave, -2.3*breath, 2*breath)
        add(p, 'Head', 4*sin(TAU*u-.45), (18 if name == 'broken' else 9)*wave, 3*breath)
        kick(p, TAU*u, 4)
        if name == 'broken':
            add(p, 'Arm.R', -15*wave, 0, 18*breath)
            add(p, 'Forearm.L', -14-12*wave)
            p['face'] = 'Lo' if .34 < u < .83 else 'Sững'
        return p
    if name in ('row', 'reverse', 'miss', 'push'):
        f = {'row': 21, 'reverse': 81, 'push': 41, 'miss': 91}[name]
        start = 31 if name in ('push', 'miss') else 11
        # A miss sweeps past the target. A push hits a wall and compresses.
        peak = .43 if name == 'push' else .63
        p = seq((0, start), (peak, f), (.72, f), (1, start))
        if f in (41, 81):
            p['turn'] = pulse(u, .04, peak, 1.)
        force = pulse(u, 0, peak, 1)
        side = -1 if name in ('reverse', 'push') else 1
        lean(p, -5*wave + 5*force, -side*5*force, 11*side*wave)
        add(p, 'Head', -6*wave, 10*wave, -4*wave)
        add(p, 'Arm.R', -10*wave, 0, 5*wave)
        add(p, 'Arm.L', 8*wave, 0, 5*wave)
        shift(p, z=(.085 if name == 'push' else -.045)*force)
        if name == 'miss':
            lean(p, 11*force, -7*force)
        if .15 < u < .88:
            p['face'] = {21: 'Cười', 81: 'Nheo', 41: 'Gồng', 91: 'Lo'}[f]
        return p
    if name in ('raise', 'lower'):
        p = mix(get(11), get(31), smooth(u if name == 'raise' else 1-u))
        add(p, 'Head', 5*wave)
        return p
    if name == 'break':
        p = seq((0, 31), (.23, 31), (.55, 51), (1, 51))
        k = pulse(u, .18, .48, .92)
        lean(p, -15*k, 6*wave)
        add(p, 'Head', -14*k, 0, -9*wave)
        shift(p, z=.17*k)
        add(p, 'Arm.R', -26*k, 0, 19*k)
        kick(p, TAU*u, 13*k)
        if u >= .23:
            p['style'], p['face'] = 51, 'Sững'
        return p
    if name == 'paddle':
        p = seq((0, 51), (.29, 101), (.70, 101), (1, 51))
        # The left hand keeps the snapped handle even when the right hand paddles.
        for joint in ('Arm.L','Forearm.L','Hand.L'):
            p['bones'][joint] = samples['P1'][0][51][joint]
        if p['style']==101:
            p['style'],p['face']=51,'Gồng'
        add(p, 'Arm.R', -43*wave, 0, 22*wave)
        add(p, 'Forearm.R', 25*wave)
        lean(p, 3*wave, -6*sin(pi*u), 17*wave)
        add(p, 'Head', -9*wave, -10*wave)
        return p
    if name == 'replace':
        p = seq((0, 51), (.25, 71), (.45, 111), (.76, 11), (1, 11))
        # Close the fingers before rolling the knuckles around the new shaft.
        if .45 < u < .76:
            hand = 'Hand.R'
            opened = samples['P1'][0][111][hand][1]
            closed = samples['P1'][0][11][hand][1]
            p['bones'][hand] = p['bones'][hand][0], opened.slerp(closed, between(u, .56, .76))
        lean(p, 10*wave, 11*wave)
        add(p, 'Head', 16*wave, 13*wave)
        if .70 < u < .96:
            p['face'] = 'Cười'
        return p
    f = {'impact': 61, 'stranded': 71, 'startle': 111}[name]
    p = seq((0, 11), (.22, f), (.65, f), (1, 11))
    k = pulse(u, 0, .26, 1)
    # These reference poses release the hands for the expression sheet.
    # In the boat the rower hangs on to the shaft as his torso recoils.
    if p['style']!=11:
        p['face']=next((s[6:] for s in samples['P1'][1][p['style']] if s.startswith('Nét · ')),'Sững')
    p['style']=11
    for bone in ('Arm.R','Arm.L','Forearm.R','Forearm.L','Hand.R','Hand.L'):
        p['bones'][bone]=samples['P1'][0][11][bone]
    add(p,'Arm.R',-9*k)
    add(p,'Arm.L',-8*k)
    shift(p, z=k*(.25 if f == 61 else .08))
    lean(p, 6*k*wave, 7*k*sin(2*TAU*u))
    add(p, 'Head', 13*wave, -11*k, 7*k)
    kick(p, 2*TAU*u, 14*k)
    return p


def motor(name, u):
    def seq(*beats):
        return sequence('P2', u, *beats)
    def get(f):
        return source('P2', f)
    a = TAU*u
    wave, breath = sin(a), cos(a)
    if name in ('idle', 'drive', 'hot', 'dead', 'ready'):
        f = {'idle': 11, 'drive': 21, 'hot': 31, 'dead': 51, 'ready': 61}[name]
        p = get(f)
        lean(p, 3*wave, 3*breath, 3*wave)
        add(p, 'Head', 5*sin(a-.5), 12*wave, 3*breath)
        kick(p, a, 4)
        if f == 31:
            add(p, 'Head', 4*sin(7*a))
            add(p, 'Arm.R', 4*sin(a*7))
            add(p, 'Arm.L', 4*sin(a*7))
        if f == 51:
            add(p, 'Forearm.L', 12*wave)
            add(p, 'Forearm.R', -12*wave)
            p['face'] = 'Sững' if .32 < u < .8 else 'Ngợp'
        if f == 61:
            draw_cord(p, .04+.04*wave)
        return p
    if name in ('dip', 'lift'):
        p = mix(get(11), get(21), u if name == 'dip' else 1-u)
        add(p, 'Head', 11*sin(pi*u))
        lean(p, 5*wave)
        return p
    if name in ('steerL', 'steerR', 'throttle', 'ease'):
        end = {'steerL': 91, 'steerR': 101, 'throttle': 31, 'ease': 11}[name]
        p = mix(get(31 if name == 'ease' else 21), get(end), smooth(u))
        lean(p, 4*wave, 4*wave, 5*wave)
        add(p, 'Head', 8*wave, (14 if name == 'steerR' else -10)*sin(pi*u))
        if name == 'throttle' and u > .43:
            p['face'] = 'Nheo'
        if name == 'ease':
            add(p, 'Head', 4*sin(3*a))
            kick(p, 2*a, 6)
            if .15 < u < .9:
                p['face'] = 'Thở phào'
        return p
    if name == 'sputter':
        p = mix(get(31), get(41), between(u, 0, .24))
        j = sin(5*a)*(.35+u*.65)
        shift(p, z=.065*j)
        lean(p, 6*j, 5*j, 5*wave)
        add(p, 'Head', -10*j, 8*wave, 4*j)
        for hand in ('R', 'L'):
            add(p, 'Arm.'+hand, 12*j)
            add(p, 'Forearm.'+hand, -7*j)
        return p
    if name in ('stall', 'panic'):
        p = seq((0, 41), (.4, 111), (.61, 111), (1, 51)) if name == 'stall' else seq((0, 11), (.32, 111), (.60, 111), (1, 11))
        shift(p, z=.11*sin(pi*u))
        add(p, 'Head', 12*wave, -14*wave)
        kick(p, a, 13*sin(pi*u))
        return p
    if name in ('pull', 'weakPull'):
        p = get(61)
        k = pulse(u, 0, .47, 1) * (.37 if name == 'weakPull' else 1)
        draw_cord(p, k)
        if name == 'weakPull':
            p['face'] = 'Sững'
        return p
    if name == 'restart':
        p = seq((0, 61), (.38, 71), (.75, 71), (1, 11))
        shift(p, z=.11*sin(pi*u))
        add(p, 'Head', -13*wave)
        if u > .17:
            p['face'] = 'Thở phào'
        return p
    p = seq((0, 21), (.26, 81), (.78, 81), (1, 21))
    k = pulse(u, 0, .25, .99)
    add(p, 'Head', 12*k, -12*k, 5*wave)
    add(p, 'Shin.R', k*10*sin(a*2))
    return p


def draw_cord(p, amount):
    slack = 1-amount
    add(p, 'Arm.R', -18*slack, 0, -32*slack)
    add(p, 'Forearm.R', 54*slack)
    add(p, 'Arm.L', -24*amount, 0, -10*amount)
    lean(p, 22*slack-4, -18*slack, -16*slack)
    add(p, 'Head', 12*slack-5, -12*slack)
    shift(p, z=-.12*slack)


def passenger(name, u):
    def get(f):
        return source('NPC', f)
    def seq(*beats):
        return sequence('NPC', u, *beats)
    a = TAU*u
    wave, breath = sin(a), cos(a)
    if name in ('sit', 'sway', 'mood1'):
        p = get(11)
        if name == 'sway':
            mix(p, get(21), .6+.35*cos(2*a))
            # Roll travels up the five vertebrae. The head follows the chest.
            shift(p, x=.13*sin(2*a), z=.05*breath)
            for i in range(1, 6):
                add(p, 'Spine.'+str(i), .6*sin(2*a), 0, 4.7*sin(2*a-.19*i))
            add(p, 'Head', 6*wave, 9*breath, 17*sin(2*a-1.57))
            # Keep the high reach. At the low point both elbows still flare
            # out enough for the hands to pass outside the shirt.
            add(p, 'Arm.R', -8*wave, 0, 14+11*cos(2*a))
            add(p, 'Arm.L', 12*wave, 0, -14-14*cos(2*a))
            p['face'] = 'Êm' if wave > .36 else 'Lo'
            kick(p, a*2, 15)
        else:
            lean(p, 3*wave, 4*wave)
            add(p, 'Head', 4*breath, 14*sin(a-.3), 7*sin(a-.8))
            kick(p, 2*a, 9 if name == 'sit' else 17)
            add(p, 'Arm.L', -5*wave, 0, 8*wave)
            if name == 'mood1':
                p['face'] = 'Êm' if .37 < u < .51 else 'Vui'
                add(p, 'Arm.R', -30-28*wave, 0, 22*breath)
                add(p, 'Forearm.R', -35-27*wave)
        return p
    if name == 'splash':
        p = seq((0, 11), (.19, 31), (.65, 31), (1, 11))
        shift(p, z=.13*pulse(u, .03, .23, .45))
        lean(p, -12*wave, 6*wave)
        add(p, 'Head', 7*wave, 13*sin(3*a))
        add(p, 'Forearm.L', 9*sin(3*a))
        p['face'] = 'Nhắm' if .08 < u < .69 else 'Gắt' if u >= .69 else 'Vui'
        p['wet'] = u > .1
        return p
    if name.startswith('grip'):
        f = int(name[-1])*10+31
        p = get(f)
        if f == 41:
            kick(p, 4*a, 23)
            # Keep the leading shoe clear of the wood on the return kick.
            add(p, 'Thigh.R', 7)
            lean(p, 3*sin(a*2), 6*wave)
            add(p, 'Head', 8*breath, 12*wave, 5*wave)
        elif f == 51:
            kick(p, 5*a, 22)
            # The inside leg needs more clearance on the tapered stern.
            add(p, 'Thigh.L', 26)
            add(p, 'Thigh.R', 15)
            lean(p, 6*sin(3*a), 8*wave)
            add(p, 'Head', 9*sin(3*a), 14*wave, 6*wave)
            p['face'] = 'Ngợp' if .37 < u < .56 else 'Nhắm'
        elif f == 61:
            lean(p, 3*wave, -4*breath-10)
            add(p, 'Head', -7+6*wave, 10*wave, 7*wave)
            kick(p, 3*a, 13)
            # Kneel beside the driver. Pre-bend both legs so raising the feet
            # to the floor cannot drive the knees behind the ankles.
            add(p, 'Thigh.L', -30)
            add(p, 'Shin.L', 45)
            add(p, 'Shin.R', 65)
        elif f == 71:
            add(p, 'Hips', 4*cos(a), 12*wave, 21*wave)
            add(p, 'Arm.L', -14*wave, 0, 21*sin(a-.4))
            add(p, 'Head', 7*wave, 9*breath, 13*sin(a-1))
            kick(p, a, 17)
        else:
            add(p, 'Hips', 0, 0, 6*sin(2*a))
            add(p, 'Arm.L', 22*wave, 0, -30*cos(3*a))
            lean(p, 3*cos(3*a), 5*sin(2*a-.6))
            add(p, 'Head', 4*wave, 12*wave, 9*sin(2*a-1.2))
            kick(p, 4*a, 18)
        # Keep the hand on its anchor. Solve the two-arm cases below.
        return p
    if name == 'climb':
        p = seq((0, 41), (.26, 91), (.67, 91), (.81, 31), (1, 11))
        # Each completed second advances the climb. The catch of the glasses
        # is in the third beat, just before dropping into the seat.
        jump = sin(pi*(u*3 % 1))**2
        shift(p, x=-.32*sin(pi*u), z=(.24+.19*u)*jump)
        lean(p, 12*sin(3*a), 13*wave, 7*wave)
        add(p, 'Head', 12*sin(3*a-.75), -17*wave)
        kick(p, 3*a, 14*sin(pi*u))
        if u > .91:
            p['face'] = 'Vui'
        return p
    if name in ('fall', 'quit'):
        # A free tumble, a full second below the water, then a bob to the surface.
        p = seq((0, 101 if name == 'quit' else 21), (.18, 111), (.48, 111),
                (.64, 21), (.89, 11), (1, 11))
        depth = 4.6*between(u, .18, .41)-2.42*between(u, .68, .90)
        shift(p, x=.32*sin(a), y=-1.04*between(u, 0, .3), z=.48*pulse(u, 0, .13, .26)-depth+.11*wave)
        add(p, 'Head', 9*wave, 14*wave)
        add(p, 'Arm.L', 0, 0, -42*sin(3*a))
        add(p, 'Arm.R', -18*breath, 0, 42*sin(3*a))
        kick(p, 3*a, 19)
        p['style'], p['face'] = 111, ('Gắt' if name == 'quit' else 'Ngợp')
        return p
    n = int(name[-1])
    if n == 2:
        p = mix(get(11), get(31), .35+.34*wave)
        add(p, 'Forearm.L', 18*sin(2*a))
        p['face'] = 'Lo'
    else:
        p = get(101)
        p['face'] = {3: 'Gồng', 4: 'Gắt', 5: 'La'}[n]
        add(p, 'Arm.L', 13*sin(3*a), 0, 12*wave)
        add(p, 'Forearm.L', 23*cos(3*a))
        add(p, 'Arm.R', -20+20*wave, 0, 14*sin(2*a))
        if n == 4:
            lean(p, 6+6*wave)
            shift(p, z=.075+.075*sin(2*a))
        if n == 5:
            lean(p, 11+5*wave, 9*wave)
            add(p, 'Head', 12+8*sin(2*a), 17*wave)
            shift(p, z=.12+.03*sin(4*a))
    lean(p, 4*wave, -4*wave)
    add(p, 'Head', 6*sin(2*a), -12*breath)
    return p


def sample(role, name, seconds):
    duration = LENGTH[role][name]
    t = seconds/abs(duration)
    u = t % 1 if duration < 0 else clamp(t)
    if role == 'P1':
        return bow(name, u)
    if role == 'P2':
        return motor(name, u)
    return passenger(name, u)


def forward(role, p):
    mats = {}
    for name, parent, rest in rests[role]:
        pos, q = p['bones'][name]
        basis = q.to_matrix().to_4x4()
        basis.translation = pos
        mats[name] = (mats[parent] @ rest if parent else rest) @ basis
    return mats


def solve_arm(role, p, side, target, hint=None):
    # Analytic two-link IK. Keep the authored pole (the elbow) and hand roll.
    names = [part+'.'+side for part in ('Arm', 'Forearm', 'Hand')]
    matrices = forward(role, p)
    ma, mb, mc = [matrices[n].translation for n in names]
    axis = target-ma
    size = max(.0001, axis.length)
    axis.normalize()
    bend = mb-ma if hint is None else hint + (mb-ma)*.4
    pole = bend - axis * bend.dot(axis)
    pole.normalize()
    l1, l2 = (ma-mb).length, (mb-mc).length
    run = (l1*l1-l2*l2+size*size)/(2*size)
    elbow = ma + axis*run + pole*max(0, l1*l1-run*run)**.5
    for name, end, goal in ((names[0], names[1], elbow), (names[1], names[2], target)):
        mats = forward(role, p)
        bone = mats[name]
        turn = (mats[end].translation-bone.translation).rotation_difference(goal-bone.translation)
        basis = bone.to_quaternion()
        loc, q = p['bones'][name]
        p['bones'][name] = loc, q @ basis.inverted() @ turn @ basis
    mats = forward(role, p)
    hand = mats[names[2]]
    shift = mats[names[1]].to_quaternion().inverted() @ (target-hand.translation)
    loc, q = p['bones'][names[2]]
    p['bones'][names[2]] = loc+shift, q


def place(role, p, pin=None):
    # Convert armature-space translations into local Hips coordinates.
    if role == 'NPC' and pin:
        anchors = samples[role][2][pin]
        mats = forward(role, p)
        sides = 'RL' if pin in (41, 51, 61) else 'R'
        d = sum((anchors['Hand.'+s]-mats['Hand.'+s].translation for s in sides), Vector())/len(sides)
        shift(p, *d)
        if len(sides) == 2:
            for s in sides:
                solve_arm(role, p, s, anchors['Hand.'+s]-d)
    loc, q = p['bones']['Hips']
    p['bones']['Hips'] = loc + Vector((p['offset'].x, p['offset'].z, -p['offset'].y)), q
    return forward(role, p)


def dress(role, p, mats):
    # The prop axis runs through the two palms, including transition frames.
    visible = samples[role][1][p['style']].copy()
    if p['face']:
        visible = {n for n in visible if not n.startswith('Nét · ')}
        visible.add('Nét · '+p['face'])
    if role == 'NPC':
        visible.discard('Gối mẫu')
        visible.discard('Mép mạn mẫu')
        visible.discard('Bùn bắn')
        visible.discard('Lấm lem')
        if p['wet']:
            visible.update(('Lấm lem', 'Bùn bắn'))
    r, l = (mats['Hand.'+s].translation for s in 'RL')
    delta = l-r
    middle = (r+l)*.5
    props = {}
    if 'Chèo mẫu' in visible:
        direction = delta.normalized()
        center = middle+direction*.04
        if p['turn']:
            # Slide and release the guiding palm for the side change.
            # The other hand remains on the shaft throughout the turn.
            axis = Quaternion((0, 1, 0), -pi*p['turn']) @ direction
            center = l-axis*(.5*delta.length-.04)*cos(pi*p['turn'])
            center.y = min(center.y, -.92)
            direction = axis
            if .08 < p['turn'] < .92:
                visible.discard('Nắm.R')
                visible.add('Xòe.R')
        props['Chèo mẫu'] = center, Vector((0, 0, 1)).rotation_difference(direction), 1.
    if 'Cán gãy' in visible:
        props['Cán gãy'] = l, Quaternion((0, 1, 0), -.68+.4*(l.z-2.27)), 1.
    if 'Tay ga mẫu' in visible:
        solo = 'Xòe.R' in visible or p['style'] == 71
        props['Tay ga mẫu'] = (l if solo else middle,
                               Quaternion((0, 1, 0), -.14) if solo else delta.to_track_quat('X', 'Z'), 1.)
    if 'Giật máy mẫu' in visible:
        cord = r - Vector((.72, -.96, 1.26))
        props['Giật máy mẫu'] = r, cord.to_track_quat('Z', 'Y'), cord.length/1.89
    if 'Dây mẫu' in visible:
        props['Dây mẫu'] = r, Quaternion(), 1.
    return visible, props


def sample_frames(duration):
    end = round(abs(duration)*FPS)
    return [*range(0, end, 2), end]


def add_curve(bag, path, axis, frames, values, discrete=False):
    # Use a STEP curve for the face and hand switches, with a single
    # mandatory value even for an always-hidden object (avoids state leak).
    points = [(f, x) for i, (f, x) in enumerate(zip(frames, values))
              if i == 0 or x != values[i-1] or
              (not discrete and (i == len(values)-1 or x != values[i+1]))]
    curve = bag.fcurves.new(path, index=axis)
    curve.keyframe_points.add(len(points))
    curve.keyframe_points.foreach_set('co', [v for f, x in points for v in (f+1, x)])
    for k in curve.keyframe_points:
        k.interpolation = 'CONSTANT' if discrete else 'LINEAR'
    curve.update()


def transform_keys(bag, prefix, frames, values):
    for i in range(3):
        add_curve(bag, prefix+'location', i, frames, [v[0][i] for v in values])
    rotations = []
    for _, q in values:
        if rotations and rotations[-1].dot(q) < 0:
            q = -q
        rotations.append(q)
    for i in range(4):
        add_curve(bag, prefix+'rotation_quaternion', i, frames, [q[i] for q in rotations])


def new_action(name, duration):
    action = bpy.data.actions.new(name)
    action.use_fake_user = True
    action['seconds'] = abs(duration)
    action['loop'] = duration < 0
    layer = action.layers.new('Diễn xuất')
    return action, layer.strips.new(type='KEYFRAME')


def slot(action, strip, obj, assign):
    entry = action.slots.new(obj.id_type, obj.name)
    if assign:
        track = obj.animation_data_create()
        track.action = action
        track.action_slot = entry
    return strip.channelbags.new(entry)


def bake(role, name, duration, frames, values, assign=False):
    action, strip = new_action(name, duration)
    rig = rigs[role]
    bag = slot(action, strip, rig, assign)
    poses, switches, prop_frames = zip(*values)
    for b in rig.pose.bones:
        transform_keys(bag, 'pose.bones["'+b.name+'"].', frames,
                       [p['bones'][b.name] for p in poses])
    for label, obj in parts[role].items():
        obj_bag = slot(action, strip, obj, assign)
        hidden = [label not in active for active in switches]
        for flag in ('hide_render', 'hide_viewport'):
            add_curve(obj_bag, flag, 0, frames, hidden, True)
        keys = [(f, d[label]) for f, d in zip(frames, prop_frames) if label in d]
        if keys:
            times = [f for f, _ in keys]
            transform_keys(obj_bag, '', times, [(p, q) for _, (p, q, _) in keys])
            add_curve(obj_bag, 'scale', 2, times, [v[2] for _, v in keys])
    return action


rigs, samples, parts, rests = {}, {}, {}, {}


def setup(scene):
    rigs.update({role: bpy.data.objects[role+' | Rig'] for role in ROLES})
    samples.update({role: read_poses(scene, r) for role, r in rigs.items()})
    # Release the broken shaft with a relaxed open hand. Correct the shared
    # pose so the hand also lines up when paddling or taking a new oar.
    rower = samples['P1'][0]
    pos, q = rower[51]['Hand.R']
    rower[51]['Hand.R'] = pos, q @ rot(55)
    # Keep the recoil of the knees, but let the shoes follow the shins.
    for foot, relax in (('Foot.L', .68), ('Foot.R', .35)):
        pos, q = rower[61][foot]
        rower[61][foot] = pos, q.slerp(rower[11][foot][1], relax)
    # Correct the reference keys before mixing them into climbs and falls.
    # The side, shin, flying and swimming poses share the reversed right leg.
    guest = samples['NPC'][0]
    for frame in (41, 61, 81, 111):
        align_knee(guest[frame], 'R')
        # Relax the toes toward Khoa's dangling pose as the calf folds.
        pos, q = guest[frame]['Foot.L']
        guest[frame]['Foot.L'] = pos, q.slerp(guest[71]['Foot.L'][1], 1. if frame == 61 else .35)
    for side in 'LR':
        align_knee(guest[51], side)  # Both knees point sideways at the stern.
        foot = 'Foot.'+side
        pos, q = guest[51][foot]
        guest[51][foot] = pos, q.slerp(guest[71][foot][1], .5)
    for role, r in rigs.items():
        parts[role] = {o.name.split(' · ', 1)[1]: o for o in r.children if o.animation_data}
        rests[role] = [(b.name, b.parent and b.parent.name,
                        b.parent.matrix_local.inverted() @ b.matrix_local if b.parent else b.matrix_local.copy())
                       for b in r.data.bones]
        r.animation_data_clear()
        r.location = (BASE[role], 0, 0)
        for o in parts[role].values():
            o.animation_data_clear()
            o.rotation_mode = 'QUATERNION'
    scene.frame_start = 1
    scene.render.fps = FPS
    scene.render.fps_base = 1
    scene.timeline_markers.clear()


def clip_frame(role, name, t):
    if role == 'NPC' and name in ('grip4', 'grip5'):
        # Isolated Actions show the two-handed hold at rest and under a
        # steady crosswind. In the player the live tether solves both.
        from gunwale import bow_hold
        return bow_hold(t, 19 if name == 'grip5' else 0)
    p = sample(role, name, t)
    pin = p['style'] if name.startswith('grip') else None
    mats = place(role, p, pin)
    return p, *dress(role, p, mats)


def library():
    for role in ROLES:
        for name, duration in LENGTH[role].items():
            frames = sample_frames(duration)
            values = [clip_frame(role, name, f/FPS) for f in frames]
            bake(role, role+'.'+name, duration, frames, values)


# A cut starts a new independent take. Within a take things are continuous.
TAKES = [(0, 'Chèo đi nào!'), (4.25, 'Cú hụt và cú chống'),
         (6.5, 'Gãy chèo • Bám mạn'), (9, 'Bốn cú giật'), (11.25, 'Ba nhịp leo'),
         (14.5, 'Bám đuôi'), (16.75, 'Ôm chân'), (19, 'Bám mạn gần mũi'),
         (20.5, 'Bay ngang'), (22.5, 'Gió lặng'), (23.5, 'Ùm!'),
         (25.75, 'Anh Khoa hết kiên nhẫn'), (30.75, 'Lại đi nhé!')]
CUTS = (0, 14.5, 16.75, 19, 25.75, 30.75)
LENGTH_EDIT = 32.0
# Entries are (start in seconds, clip, blend-in seconds).
EDIT = {
    'P1': [
        (0,'idle',0), (1.25,'row',.09), (1.65,'idle',.08), (1.90,'row',.09),
        (2.30,'idle',.09), (2.55,'row',.09), (2.95,'idle',.09),
        (3.35,'reverse',.08), (3.75,'idle',.1), (4.25,'raise',.05),
        (4.4,'brace',.05), (4.6,'miss',.04), (5,'brace',.08),
        (5.8,'push',.04), (6.2,'brace',.06), (6.5,'break',.08),
        (7,'broken',.18), (7.8,'paddle',.15), (8.4,'broken',.12),
        (8.65,'paddle',.10), (9.25,'broken',.15), (10.2,'paddle',.12),
        (10.8,'broken',.12), (13.25,'replace',.14),
        (14.5,'impact',0), (15.1,'idle',.12), (15.8,'row',.10), (16.2,'idle',.08),
        (16.75,'stranded',0), (17.75,'idle',.12), (19,'idle',0),
        (20.05,'row',.1), (20.45,'idle',.08), (22.55,'reverse',.09),
        (22.95,'idle',.12), (23.5,'startle',.12), (24.1,'idle',.14),
        (25.75,'idle',0), (29.1,'stranded',.14), (30.1,'idle',.1),
        (30.75,'idle',0)],
    'P2': [
        (0,'idle',0), (.85,'dip',.06), (1.1,'throttle',.06), (3.1,'drive',.12),
        (3.45,'steerL',.12), (4.25,'steerR',.23), (5.1,'hot',.19),
        (6.5,'sputter',.15), (7.5,'stall',.08), (8,'dead',.12),
        (8.65,'ready',.30), (9,'pull',.05), (9.3,'ready',.05),
        (9.45,'pull',.05), (9.75,'ready',.05), (9.9,'pull',.05),
        (10.2,'ready',.05), (10.35,'pull',.04), (10.5,'restart',.12),
        (10.8,'idle',.1), (11.3,'dip',.1), (11.55,'drive',.09),
        (12.35,'lift',.08), (12.6,'idle',.16), (14.5,'panic',0),
        (15.1,'ease',.28), (16.75,'drive',0), (17.1,'tuck',.12),
        (18.1,'drive',.21), (19,'idle',0), (20.0,'dip',.08),
        (20.25,'throttle',.09), (22.25,'ease',.1), (23.5,'panic',.1),
        (24.1,'idle',.18), (25.75,'idle',0), (29.25,'panic',.1),
        (29.85,'idle',.12), (30.75,'idle',0)],
    'NPC': [
        (0,'sit',0), (1.38,'sway',.28), (3.95,'sit',.35), (4.77,'splash',.09),
        (5.77,'mood2',.21), (6.5,'grip1',.3), (11.25,'climb',.3),
        (14.25,'sit',.2), (14.5,'grip2',0), (16.75,'sway',0),
        (17.05,'grip3',.3), (19,'grip4',0), (20.5,'grip5',.3),
        (22.5,'grip4',.3), (23.5,'fall',.25), (25.75,'mood1',0),
        (26.75,'mood2',.23), (27.75,'mood3',.25), (28.75,'mood4',.18),
        (29.75,'mood5',.22), (30.75,'sit',0)]
}


def performance(role, t):
    track = EDIT[role]
    idx = max(i for i, entry in enumerate(track) if entry[0] <= t)
    start, name, fade = track[idx]
    local = t-start
    p = sample(role, name, local)
    if fade and local < fade:
        old_start, old_name, _ = track[idx-1]
        p = mix(sample(role, old_name, start-old_start), p, smooth(local/fade))
    pin = None
    if role == 'NPC':
        if 4.88 <= t < 13.7:
            p['wet'] = True
        if 6.5 <= t < 14.25 or 14.5 <= t < 16.75:
            from gunwale import catch as grip_hull
            aft = t >= 14.5
            return grip_hull(aft, t-14.5 if aft else t-6.5,
                             0. if aft else max(0.,t-11.25), front=True, wet=p['wet'])[:3]
        if 16.75 <= t < 19:
            # Put the hand on the actual raised right knee in the ensemble.
            catch = between(t, 17.05, 17.35)
            lift = pulse(t, 17.08, 17.38, 18.18)
            shift(p, catch*(2.46+.09*lift), -.01*catch, (-.36+.12*lift)*catch)
            add(p, 'Head', (3+9*(1-lift))*catch, -8*catch, 19*catch)
            if catch > .68:
                # Work in NPC space. Keep both hands on the moving shin as
                # the helmsman's knee comes up and then settles back.
                helm = performance('P2', t)[0]
                bones = forward('P2', helm)
                knee = bones['Shin.R'].translation
                ankle = bones['Foot.R'].translation
                root = Vector((BASE['P2']+.82-BASE['NPC'], 0, 0))
                for side, along, dx in [('R', .17, -.135), ('L', .44, .05)]:
                    target = knee.lerp(ankle, along)+root+Vector((dx,-.16,0))-p['offset']
                    now = forward(role, p)['Hand.'+side].translation
                    solve_arm(role, p, side, now.lerp(target, between(catch, .68, 1)))
        if 19 <= t < 23.5:
            from gunwale import bow_hold
            wind = 19*between(t,20.5,21.18)*(1-between(t,22.17,22.85))
            return bow_hold(t-19, wind, on_boat=True)
        if 23.5 <= t < 23.75:
            from gunwale import bow_hold
            held = bow_hold(4.5, 0, on_boat=True)[0]
            p = mix(held, sample(role, 'fall', local), smooth(local/fade))
    elif role == 'P2' and 16.75 <= t < 19:
        add(p, 'Head', 0, 7, 13)
        lean(p, -6, 11)
        add(p, 'Thigh.R', 0, 0, 31)
        add(p, 'Arm.R', -30, 0, -30)
        if t > 17.58:
            hold = between(t, 17.58, 17.89)
            for arm in ('Arm.R','Forearm.R','Hand.R','Arm.L','Forearm.L','Hand.L'):
                a, b = p['bones'][arm]
                c, d = samples[role][0][81][arm]
                p['bones'][arm] = a.lerp(c,hold), b.slerp(d,hold)
            if hold > .45:
                p['style'] = 81
                p['face'] = 'Sững'
        add(p, 'Thigh.R', -9)
    if role == 'P2' and 8.64 <= t < 10.81:
        shift(p, z=.32*between(t,8.64,8.98)*(1-between(t,10.5,10.81)))
    if 23.50 <= t < 25.75 and role != 'NPC':
        look = between(t, 23.50, 23.73)
        # Look toward the splash first, then follow him down.
        p['bones']['Head'] = (Vector(), rot((4+22*between(t,23.74,24.15))*look,
                                        (32 if role == 'P1' else -36)*look, 0))
        p['face'] = 'Sững'
    if 30.75 <= t:
        beat = t-30.75
        jump = pulse(beat, .1, .37, .68)
        shift(p, z=.15*jump)
        add(p, 'Head', -9*jump, 0, 6*jump)
        p['face'] = {'P1': 'Cười', 'NPC': 'Vui', 'P2': 'Thở phào'}[role]
    mats = place(role, p, pin)
    active, props = dress(role, p, mats)
    if 23.53 <= t < 24.23 and role != 'NPC':
        loose = pulse(t, 23.53, 23.74, 24.23)
        resting = {'P1': ('Chèo mẫu', Vector((-.12,-.94,1.21)), 1.39),
                   'P2': ('Tay ga mẫu', Vector((.16,-.78,1.79)), -.09)}
        prop, pos, tilt = resting[role]
        active.add(prop)
        dest = Quaternion((0,1,0),tilt)
        p0, q0, sc = props.get(prop, (pos,dest,1.))
        props[prop] = p0.lerp(pos,loose),q0.slerp(dest,loose),sc
    return p, active, props


def ensemble(scene):
    frames = sorted(set(sample_frames(LENGTH_EDIT)) | {round(t*FPS)-1 for t in CUTS if t})
    tiller = []
    for role in ROLES:
        rows = [performance(role, f/FPS) for f in frames]
        act = bake(role, role+' • Chuyến thử', LENGTH_EDIT, frames, rows, assign=True)
        if role == 'P2':
            bag = act.layers[0].strips[0].channelbags[0]
            seats = [BASE[role]+(-1.02 if 14.5 <= f/FPS < 16.75 else .82 if 16.75 <= f/FPS < 19 else 0)
                     for f in frames]
            add_curve(bag, 'location', 0, frames, seats)
            for f,x,(_,_,props) in zip(frames,seats,rows):
                handle = props.get('Tay ga mẫu')
                pin = None
                if handle:
                    pos,q,_ = handle
                    pin = Vector((x,0,0))+pos+q@Vector((.39,0,0))
                tiller.append((f,pin))
    scene.frame_end = int(LENGTH_EDIT*FPS)
    for sec, caption in TAKES:
        scene.timeline_markers.new(caption, frame=1+round(sec*FPS))
    scene.frame_set(1)
    return tiller
