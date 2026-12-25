import { createTether, createMotion, createLean, createDrop, airPush } from './tether.mjs';
import * as motion from '../../../src/characters/motion-curves.mjs';

// Blender exports each rigid piece in armature space. The ten values per
// sample are translation, quaternion xyzw, scale. Zero scale hides a piece.
export function parseModel(bytes) {
  const size = new DataView(bytes).getUint32(0, true);
  const data = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size)));
  for (const c of Object.values(data.clips)) {
    for (const [track, offset] of Object.entries(c.tracks)) {
      c.tracks[track] = new Float32Array(bytes, offset, c.times.length * 10);
    }
  }
  return { ...data, bytes };
}

export async function loadModel() {
  const file = await fetch('./trio.bin.gz');
  if (!file.ok) throw new Error('Thiếu dữ liệu nhân vật trio.bin.gz');
  const unpacked = file.body.pipeThrough(new DecompressionStream('gzip'));
  return parseModel(await new Response(unpacked).arrayBuffer());
}

const smooth = x => x * x * (3 - 2 * x);
const seats = { P1: [-3.36,0,.112], P2: [3.02,0,-.29], NPC: [.03,0,.044] };
// Leave the centre bench and stern lashings free between the two fists.
// 4 is where a braking boat throws him, just behind the bow paddler. 5 is the
// rim beside the helmsman, caught when a gust tears him off the shin.
const rimStations = { 1: [-.345,.84], 2: [4.32,5.52], 4: [-2.33,-1.145], 5: [1.42,2.605] };
const kneeSeat = [1.99, -.152, -.099];
const rad = Math.PI / 180;
const add = (a,b) => a.map((x,i) => x+b[i]);
const sub = (a,b) => a.map((x,i) => x-b[i]);
const mul = (a,k) => a.map(x => x*k);
const lerp = (a,b,t) => a.map((x,i) => x+(b[i]-x)*t);
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = a => mul(a,1/Math.max(1e-7,Math.hypot(...a)));
const clampUnit = t => Math.max(0, Math.min(1, t));
const windowEase = (t, a, b) => smooth(clampUnit((t-a)/(b-a)));

export function transform(v, point) {
  const q = v.subarray(3,6), p = point.map((x,i) => x*v[7+i]);
  return add(add(p, mul(cross(q,add(cross(q,p),mul(p,v[6]))),2)),v);
}

function move(v, delta) {
  for (let i=0; i<3; i++) v[i] += delta[i];
}

// Apply a world-space yaw. The visual spine counter-rotates from the pelvis,
// leaving both hands and their props in the original acting frame.
function yaw(v, angle) {
  const x=v[0], y=v[1], c=Math.cos(angle), s=Math.sin(angle);
  const h=Math.cos(angle/2), k=Math.sin(angle/2), qx=v[3], qy=v[4], qz=v[5], qw=v[6];
  v[0]=c*x-s*y; v[1]=s*x+c*y;
  v[3]=h*qx-k*qy; v[4]=h*qy+k*qx; v[5]=h*qz+k*qw; v[6]=h*qw-k*qz;
}

// M R = (M R M) M, M = diag(-1,1,1). The shader applies inverse-transpose
// scaling to normals and draws both windings, so faces remain correctly lit.
function mirror(v) {
  v[0] *= -1;
  v[4] *= -1;
  v[5] *= -1;
  v[7] *= -1;
}

function roll(v, angle) {
  const y=v[1], z=v[2], c=Math.cos(angle), s=Math.sin(angle);
  const h=Math.cos(angle/2), k=Math.sin(angle/2), qx=v[3], qy=v[4], qz=v[5], qw=v[6];
  v[1]=c*y-s*z; v[2]=s*y+c*z;
  v[3]=h*qx+k*qw; v[4]=h*qy-k*qz; v[5]=h*qz+k*qy; v[6]=h*qw-k*qx;
}

function boneTurn(v, before, after, pivot, position) {
  const a = unit(before), b = unit(after);
  const [x,y,z,w] = unit([...cross(a,b), 1+dot(a,b)]);
  prependRotation(v, [x,y,z,w]);
  // The authored arms point down local Z. A small extra reach can be needed
  // during the transition into or out of the motor operator's knee tuck.
  v[9] *= Math.hypot(...after) / Math.max(.001, Math.hypot(...before));
  move(v, sub(position, transform(v,pivot)));
}

// Two-link IK with the authored elbow or knee as pole. Keep both joints
// connected even when two widely separated gestures are fading into one another.
function reachTarget(upper, lower, end, target, hint) {
  const a=transform(upper.value,upper.pivot), b=transform(lower.value,lower.pivot);
  const c=transform(end.value,end.pivot);
  const segment=sub(transform(upper.value,lower.pivot),a);
  const shaft=sub(transform(lower.value,end.pivot),b);
  const reach=sub(target,a), axis=unit(reach);
  const bend=hint ? add(hint,mul(sub(b,a),.4)) : sub(b,a);
  const pole=unit(sub(bend,mul(axis,dot(axis,bend))));
  // Solve with the rest lengths, so a limb stretched by an earlier pass recovers.
  const l=Math.hypot(...sub(lower.pivot,upper.pivot)), r=Math.hypot(...sub(end.pivot,lower.pivot));
  const d=Math.max(.001,Math.hypot(...reach));
  const run=d >= l+r ? d*l/(l+r) : (l*l-r*r+d*d)/(2*d);
  const elbow=add(add(a,mul(axis,run)),mul(pole, Math.sqrt(Math.max(0,l*l-run*run))));
  boneTurn(upper.value,segment,sub(elbow,a),upper.pivot,a);
  boneTurn(lower.value,shaft,sub(target,elbow),lower.pivot,elbow);
  move(end.value,sub(target,c));
}

/** Rotate a rigid piece about a point in boat space. */
function spin(v, q, pivot) {
  const turned = transform(new Float32Array([0,0,0,...q,1,1,1]),sub([v[0],v[1],v[2]],pivot));
  prependRotation(v,q);
  v.set(add(turned,pivot));
}
const between = (a,b,k=1) => {
  const q = unit4([...cross(a,b),1+dot(a,b)]);
  return k===1 ? q : unit4([q[0]*k,q[1]*k,q[2]*k,1-k+q[3]*k]);
};
const unit4 = q => { const l=Math.hypot(...q)||1; return q.map(x=>x/l); };
const inverse = ([x,y,z,w]) => [-x,-y,-z,w];

// Elbows point out, back and down from a torso that faces `actor.torso`.
function elbow(actor, side) {
  const out = side === 'L' ? 1 : -1, a = actor.torso;
  return [.65*out*Math.cos(a)-.85*Math.sin(a), .65*out*Math.sin(a)+.85*Math.cos(a), -.52];
}

// Never ask a limb for more than its own length.
function withinReach(upper, lower, end, target) {
  const a=transform(upper.value,upper.pivot), d=sub(target,a);
  const most=.995*(Math.hypot(...sub(lower.pivot,upper.pivot))+Math.hypot(...sub(end.pivot,lower.pivot)));
  return add(a,mul(d,Math.min(1,most/Math.max(.001,Math.hypot(...d)))));
}

function holdKnee(actor, side, target) {
  reachTarget(actor.parts.get('Arm.'+side), actor.parts.get('Forearm.'+side),
    actor.parts.get('Hand.'+side+'|Nắm.'+side), target);
}

// Rotate rigid geometry about a pivot without changing its scale or rest frame.
function pitchAt(v, x, z, angle) {
  const c = Math.cos(angle), s = Math.sin(angle), h = Math.cos(angle/2), k = Math.sin(angle/2);
  const [px, , pz, qx, qy, qz, qw] = v;
  v[0] = x + c*(px-x) + s*(pz-z);
  v[2] = z - s*(px-x) + c*(pz-z);
  v[3] = h*qx + k*qz;
  v[4] = h*qy + k*qw;
  v[5] = h*qz - k*qx;
  v[6] = h*qw - k*qy;
}

const identity = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1];
const hinge = [6.181,0,1.2];
const hub = [6.439,0,-.29];

function stagePose(m, t, drive, rotation, boat) {
  const v = m.pose;
  v.set(identity);
  // Older local packs may still contain the two stand-in posts.
  if (m.track==='supportL' || m.track==='supportR') { v.fill(0,7); return; }
  if (m.track === 'screw' || m.track === 'shaft') {
    // Spin in the propeller's local space before tilting the whole shaft.
    if (m.track === 'screw') {
      move(v,mul(hub,-1));
      roll(v,rotation);
      move(v,hub);
    }
    move(v,mul(hinge,-1));
    pitchAt(v,0,0,(-50+16*drive.depth)*rad*(1-drive.depth));
    yaw(v,-.5*rad*drive.angle);
    move(v,hinge);
  }
  if (m.track === 'rock') {
    if (t == null && !boat?.rock) { v[7] = v[8] = v[9] = 0; return; }
    if (boat?.rock) {
      v[0] = (boat.x-boat.rock.x)*2.2;
      v[1] = (boat.y-boat.rock.y)*2.2;
      yaw(v,-boat.yaw);
    } else v[0] = -7.04+Math.min(0,t)*3.45;
    v[2] = -0.18;
  } else if (t > 0) {
    // Illustration after F2. Match the stern's pivot for the whole motor.
    const side = m.track === 'bow' ? -1 : 1;
    const recoil = Math.sin(Math.PI * Math.min(1, t / 0.49));
    const sink = windowEase(t, 0.24, 2.45);
    pitchAt(v, side * 3, 0, side * (0.15 * recoil - 0.27 * sink));
    v[0] += side * 0.66 * windowEase(t, 0, 1.9);
    v[1] += side * 0.21 * sink;
    v[2] += 0.10 * recoil - 0.67 * sink + 0.04 * Math.sin(3*t);
  }
}

// The exported links run from the origin along local +Z. The pull cord
// points down local -Z, so its handle stays at the wrist throughout a pull.
function beam(v, a, b, length = 1) {
  const delta = sub(b,a), dir = mul(unit(delta),Math.sign(length));
  const q = dir[2] < -.9999999 ? [1,0,0,0] : unit([-dir[1],dir[0],0,1+dir[2]]);
  v.set(a); v.set(q,3);
  v[9] = Math.hypot(...delta) / Math.abs(length);
}

/** How far into the working part of a stroke the paddler is, 0 to 1. */
function strokeWeight(s) {
  if (!['P1.row','P1.reverse','P1.push'].includes(s.clip)) return 0;
  return windowEase(s.time,0,.108);
}

// Keep the tip where it meets water or stone. Swing the shaft, not the wrist,
// into the cone each arm can reach from its own moving shoulder.
function fitShaft(tip,guide,grips) {
  let axis=unit(sub(guide,tip));
  for (let i=0;i<8;i++) {
    let clear=true;
    for (const {shoulder,lo,hi} of grips) {
      const along=Math.max(lo,Math.min(hi,dot(sub(shoulder,tip),axis)));
      const d=sub(shoulder,add(tip,mul(axis,along)));
      const r=Math.hypot(...d);
      if (r<=1.025) continue;
      axis=unit(add(axis,mul(d,(1-1.025/r)/along)));
      clear=false;
    }
    if (clear) break;
  }
  return axis;
}

// Intersect a 1.05-unit reach sphere with the usable part of the shaft.
function gripDistance(tip,axis,shoulder,lo,hi,wanted) {
  const d=sub(shoulder,tip), near=dot(d,axis);
  const span=Math.sqrt(Math.max(0,1.05**2-dot(d,d)+near*near));
  return Math.max(lo,Math.min(hi,Math.max(near-span,Math.min(near+span,wanted))));
}

function paddleStroke(rower, s, boat) {
  const paddle = rower.parts.get('prop|Chèo mẫu').value;
  const planted = boat?.rock && ['P1.raise','P1.brace','P1.break'].includes(s.clip);
  if (!paddle[7] && !planted) return;
  const reverse = s.clip==='P1.reverse', push = s.clip==='P1.push';
  if (paddle[7] && !planted && rower.recovering) {
    // The shaft has to clear the water as a single rigid object. A straight
    // blend of two independent hands can leave the lower wrist off the wood.
    const base=transform(paddle,[0,0,-2.625]);
    // In the front view the rower sits at a different angle. Sweep the
    // blade round the outside of the plank until it clears the gunwale.
    const lift=!rower.pilot && s.clip==='P1.brace' ? .52*Math.sin(Math.PI*s.time/rower.fade)**2 : 0;
    const tip=add(base,[0,lift,0]);
    const grips=['L','R'].map(side=>{
      const palm=rower.hands[side].find(t=>t.value[7]);
      return { palm, shoulder:joint(rower,'Arm.'+side), side,
        lo:side==='L' ? 2.92 : 1.8, hi:side==='L' ? 3.4 : 2.62 };
    });
    const center=transform(paddle,[0,0,0]);
    const axis=fitShaft(tip,center,grips);
    spin(paddle,between(unit(sub(center,base)),axis),base);
    move(paddle,[0,lift,0]);
    for (const {side,palm,shoulder,lo,hi} of grips) {
      const along=dot(sub(joint(rower,palm.name),tip),axis);
      const fixed=gripDistance(tip,axis,shoulder,lo,hi,along);
      const arm=[rower.parts.get('Arm.'+side),rower.parts.get('Forearm.'+side),palm];
      reachTarget(...arm,withinReach(...arm,add(tip,mul(axis,fixed))));
    }
    return;
  }
  if (s.clip==='P1.idle' || (!planted && s.clip==='P1.brace' && rower.fade && s.time<rower.fade)) {
    const offset = Math.max(0,1.16-transform(paddle,[0,0,-2.625])[2]) *
      (rower.fade ? windowEase(s.time,0,.10) : 1);
    if (offset>0 || (rower.fade && s.time<rower.fade)) {
      const lift=s.clip==='P1.brace' && !rower.pilot ? .135*Math.sin(Math.PI*s.time/rower.fade) : 0;
      move(paddle,[0,.32*offset+lift,offset]);
      for (const side of ['R','L']) {
        const hand = rower.hands[side].find(t=>t.value[7]);
        const home=side==='R' ? -.65 : .535;
        const axis=unit(sub(transform(paddle,[0,0,1]),paddle));
        const current=dot(axis,sub(joint(rower,hand.name),paddle));
        const contact = transform(paddle,[0,0,rower.fade ? current+(home-current)*windowEase(s.time,0,rower.fade) : home]);
        const arm = [rower.parts.get('Arm.'+side),rower.parts.get('Forearm.'+side),hand];
        reachTarget(...arm,withinReach(...arm,contact));
      }
    }
    return;
  }
  if (!planted && !reverse && !push && s.clip!=='P1.row') return;
  // The power phase ends at .4 s. Recovery uses the blend into idle/brace.
  // Blender +Y points to starboard, opposite the port force on the hull.
  const q = windowEase(s.time,.06,.395);
  const k = planted ? (1-windowEase(boat.rock.x-boat.x,3.82,4.91)) *
    (s.clip==='P1.raise' ? windowEase(s.time,0,.15) : 1) : windowEase(s.time,0,push ? .10 : .082);
  if (k<=0) return;
  // In play the side stroke reaches full force at 45°. Fade the forward
  // travel of the blade to zero for a purely transverse sweep.
  const sweep=Math.max(-1,Math.min(1,s.angle/(rower.pilot ? 45 : 20)));
  const advance=rower.pilot ? Math.max(0,1-Math.abs(s.angle)/90) : 1;
  const blade = planted ? [-6.76,.83,.60] : push ? [-4.23-.36*q,1.65,-.19] :
    reverse ? [-3.96-.98*q,1.68,-.26] : [-4.60+.76*advance*(q-.5),1.7+.54*sweep*(q-.5),-.26];
  if (!planted && !push) blade[1]+=.26*(1-windowEase(s.time,.045,.128));
  if (!rower.pilot || planted || push) {
    // Brace over the near shoulder. The torso already inherits its last
    // tilt on the first frame of the brace and break transitions.
    const bend=planted ? k*(s.clip==='P1.raise' ? 1 : windowEase(s.time,0,rower.fade || .001)) *
      (s.clip==='P1.break' ? 1-windowEase(s.time,.08,.23) : 1) : 0;
    const shoulders=sub(joint(rower,'Arm.L'),joint(rower,'Arm.R'));
    const turn=planted ? (-56*rad-rower.torso)*bend :
      push ? (-76*rad-Math.atan2(shoulders[1],shoulders[0]))*k : -33*rad*windowEase(s.time,0,.12);
    const pivot=joint(rower,'Hips');
    for (const part of rower.tracks) if (part.layer!=='legs' && part.name!=='Hips' && part.value[7] && !part.name.startsWith('prop|')) {
      spin(part.value,[0,0,Math.sin(turn/2),Math.cos(turn/2)],pivot);
      if (bend) spin(part.value,unit4([.085*bend,-.157*bend,0,1]),pivot);
      if (push) spin(part.value,unit4([-.104*k,-.064*k,0,1]),pivot);
    }
    rower.torso+=turn;
  }
  if (!paddle[7]) return;
  const lean = rower.lean, sway = lean && new Float32Array([0,0,0,...unit4([-lean.y/2,lean.x/2,0,1]),1,1,1]);
  const neutral = point => sway ? add(lean.at,transform(sway,sub(facing(point),lean.at))) : facing(point);
  const facing = point => {
    if (!rower.pilot) return point;
    const turn = -37*rad, x=point[0]-seats.P1[0], y=point[1];
    return [seats.P1[0]+Math.cos(turn)*x-Math.sin(turn)*y,Math.sin(turn)*x+Math.cos(turn)*y,point[2]];
  };
  const raising=s.clip==='P1.raise';
  const origin = planted && raising ? transform(paddle,[0,0,-2.625]) :
    planted ? neutral([-5.96,.82,2.34]) :
    neutral(push ? [-5.96,.82,2.34] : [-5.83,.83,1.16]);
  const tip = lerp(origin,blade,k);
  const chest=joint(rower,'Spine.5');
  const guide = planted ? [-4.70,-.38,1.96] : add(chest,[-.86,-.16,-.17]);
  const target = lerp(planted && raising ? [paddle[0],paddle[1],paddle[2]] :
    planted ? neutral([-3.88,-.74,2.67]) :
    neutral(push ? [-3.88,-.74,2.67] : [-3.94,-.65,2.22]),guide,k);
  const grips=['L','R'].map(side=>({
    side, shoulder:joint(rower,'Arm.'+side), lo:side==='L' ? 2.96 : 1.82, hi:side==='L' ? 3.38 : 2.62,
    grip:side==='L' ? 3.16+.085*k : 1.975+(planted ? .57*k : .34*windowEase(s.time,0,.145))
  }));
  const axis = fitShaft(tip,target,grips);
  const center = add(tip,mul(axis,2.625));
  beam(paddle,center,add(center,axis));
  // Present the broad blade to the flow rather than cutting it edge-on.
  if (reverse || push || planted) {
    const a=(planted ? 11*rad : Math.PI/4)*k;
    prependRotation(paddle,[...mul(axis,Math.sin(a)),Math.cos(a)]);
  }
  for (const {side,shoulder,grip,lo,hi} of grips) {
    const upper=rower.parts.get('Arm.'+side), lower=rower.parts.get('Forearm.'+side);
    let hand = rower.hands[side].find(t => t.value[7]);
    if (push && !hand.name.includes('Nắm')) {
      const fist=rower.parts.get('Hand.'+side+'|Nắm.'+side);
      fist.value.set(hand.value);
      hand.value.fill(0,7);
      hand=fist;
    }
    const along=gripDistance(tip,axis,shoulder,lo,hi,grip);
    const dst=withinReach(upper,lower,hand,add(tip,mul(axis,along)));
    // The top hand works with a raised elbow, the lower one with a dropped elbow.
    reachTarget(upper,lower,hand,dst,mul(side==='L' ? [0,-1,.15] : elbow(rower,side),k*k*.6));
  }
  // On the next transition undo the hull's sway only. The reach belongs
  // to the stroke and must carry through the start of the recovery.
  if (lean && !planted) {
    lean.x+=.04*strokeWeight(s);
    lean.y-=.27*strokeWeight(s);
  }
}

// Preserve the wrist joint when switching between the open hand and fist.
function gripHand(actor, side, closed, point, hint) {
  const before=actor.hands[side].find(h=>h.value[7]);
  const hand=actor.parts.get('Hand.'+side+'|'+(closed?'Nắm.':'Xòe.')+side);
  if (before!==hand) {
    hand.value.set(before.value);
    before.value.fill(0,7);
  }
  const chain=[actor.parts.get('Arm.'+side),actor.parts.get('Forearm.'+side),hand];
  const wrist=withinReach(...chain,point);
  reachTarget(...chain,wrist,hint);
  return {hand,wrist};
}

// Game angles are positive to port. Boat-space +Y runs to starboard.
// Rotate the blade over the bow before dipping it on the other side.
function gamePaddle(actor, s, clock, cut) {
  const paddle=actor.parts.get('prop|Chèo mẫu').value;
  const stub=actor.parts.get('prop|Cán gãy').value;
  const t=s.time, rowing=s.clip==='P1.row'||s.clip==='P1.reverse', push=s.clip==='P1.push';
  const snap=s.clip==='P1.break', handStroke=s.clip==='P1.paddle';
  const broken=handStroke||s.clip==='P1.broken'||(snap && t>=.1);
  const desired=s.clip==='P1.idle' && Math.abs(s.angle)>3 ? -Math.sign(s.angle) : -(s.side || Math.sign(s.angle) || 1);
  if (cut || !actor.swap) actor.swap={from:desired,to:desired,start:clock};
  if (desired!==actor.swap.to && !snap) {
    actor.swap={from:actor.across,to:desired,start:clock-(rowing||handStroke ? Math.min(t,.08) : 0)};
  }
  const swap=actor.swap;
  const progress=clampUnit((clock-swap.start)/.235);
  const side=actor.across=swap.from+(swap.to-swap.from)*(.4*progress+.6*smooth(progress));
  const reach=Math.sin(side*Math.PI/2), crossing=Math.cos(side*Math.PI/2);
  const q=motion.sweep(t), pull=s.clip==='P1.reverse'?1-q:q;
  const load=(rowing||push ? motion.immerse(t) : 0)*(1-crossing);
  const brace=snap ? 1-windowEase(t,.07,.18) : s.clip==='P1.raise' ? windowEase(t,0,.15) :
    s.clip==='P1.brace' ? 1 : s.clip==='P1.lower' ? 1-windowEase(t,0,.15) :
    s.clip==='P1.miss' ? 1-.93*Math.sin(Math.PI*clampUnit(t/.4)) : push ? 1-load : 0;
  const lean=handStroke ? motion.reach(t) : 0;
  const recoil=snap ? motion.snap(t) : 0;
  leanBody(actor,[-.25*load-.28*lean+.32*recoil,
    reach*(.37*load-.21*recoil+.06*brace)+desired*1.28*lean]);
  paddle.set(identity); stub.fill(0,7);
  if (cut || !snap) actor.beforeBreak=null;
  if (broken) {
    paddle.fill(0,7);
    const dir=desired, stroke=dir<0?'L':'R', other=dir<0?'R':'L';
    // Recoil from the actual grips on the last intact frame. The blade
    // separates immediately, but the elbows take time to follow it.
    const recover=windowEase(t,.1,.27), forward=motion.palm(t);
    const releaseHand=(side,closed,target,hint)=>{
      const from=actor.beforeBreak?.[side];
      if (from) {
        target=lerp(from.wrist,target,recover);
        hint=lerp(from.hint,hint,recover);
      }
      const result=gripHand(actor,side,closed,target,hint);
      if (from && recover<1) alignPalm(actor,side,{shaft:from.axis,crossing:recover});
      else if (side===stroke) alignPalm(actor,side,{dip:mul(unit([-.28+.56*forward,dir*.19,-1]),lean)});
      else alignPalm(actor,side);
      return result;
    };
    // The free hand plants fingers-first, sweeps towards the hip, then exits.
    const contact=[-4.08+1.12*forward,dir*(1.62+.18*Math.sin(forward*Math.PI)),.16];
    const target=lerp([-3.98,dir*(1+.28*recoil),1.76+recoil],contact,lean);
    const {hand}=releaseHand(stroke,false,target,lerp(elbow(actor,stroke),[.4,dir,-.18],lean));
    const release=snap ? windowEase(t,.29,.49) : 1;
    const palm=lerp(add(joint(actor,'Arm.'+other),[-.56,-dir*.18,-.35+.45*recoil]),
      [-3.98,-dir,1.76],release);
    const handle=releaseHand(other,release<.5,palm,elbow(actor,other));
    if (release<1) {
      stub.set(identity);
      const fall=windowEase(release,.5,1);
      const at=add(handle.wrist,[.24*fall,0,-1.43*fall]);
      beam(stub,at,add(at,[-.22-fall,-dir*.7,.7-fall]));
    }
    return handStroke ? transform(hand.value,add(hand.pivot,[0,0,.43])) : null;
  }
  const sweep=Math.min(1,Math.abs(s.angle)/45);
  const blade=push ? [-4.80-.63*q,1.68,-.24] :
    [-4.98+(1.12-.32*sweep)*pull,2.76+(.1-.44*sweep)*(pull-.5),-.34];
  const tip=lerp([-4.65-1.87*crossing-.4*brace,2.19+.24*brace,1.15+.76*crossing+1.12*brace],blade,load);
  tip[1]*=reach;
  const guide=lerp([-4.11+.12*crossing,.04*reach,2.41+.19*brace],[-4.22,.14*reach,2.16],load);
  const grips=['L','R'].map(name=>{
    const lower=(name==='R'?1:-1)*reach;
    const grip=2.625-lower*(.60-.14*load);
    return {name,shoulder:joint(actor,'Arm.'+name),lo:grip-.16,hi:grip+.16,grip};
  });
  const axis=fitShaft(tip,guide,grips), center=add(tip,mul(axis,2.625));
  beam(paddle,center,add(center,axis));
  const feather=reach*((1-load)*.58+.46*sweep*load);
  prependRotation(paddle,[...mul(axis,Math.sin(feather)),Math.cos(feather)]);
  for (const {name,shoulder,lo,hi,grip} of grips) {
    const release=name==='L' ? windowEase(crossing,.56,.96) : 0;
    const distance=gripDistance(tip,axis,shoulder,lo,hi,grip);
    const contact=add(tip,mul(axis,distance));
    const target=add(contact,[0,-.35*release,.16*release]);
    const out=name==='R'?1:-1;
    const hint=[.14+.3*out*reach,.62*out,-1.2];
    const {wrist}=gripHand(actor,name,!release,target,hint);
    if (snap) (actor.beforeBreak??={})[name]={wrist,hint,axis};
    alignPalm(actor,name,{shaft:axis,crossing});
  }
  return rowing||push ? tip : null;
}

// The separate hand meshes do not inherit the forearm bone. Their fingers
// extend along +Z and the grip crosses the palm along X. Solve both axes
// after IK without moving the wrist socket or changing either bone length.
const direction = (v, axis) => unit(sub(transform(v,axis),v));
function rollGrip(v, pivot, normal, across) {
  const x = direction(v,[1,0,0]);
  const angle = Math.atan2(dot(cross(x,across),normal),dot(x,across));
  spin(v,[...mul(normal,Math.sin(angle/2)),Math.cos(angle/2)],pivot);
}
function alignPalm(actor, side, {across,shaft,crossing,dip}={}) {
  const hand=actor.hands[side].find(h=>h.value[7]);
  const wrist=transform(hand.value,hand.pivot);
  const forearm=unit(sub(wrist,joint(actor,'Forearm.'+side)));
  let aim=forearm;
  if (!across) {
    // Carry a relaxed palm from bow-facing (-X) onto the forearm. When the
    // shaft passes end-on, its projection alone would flip the thumb 180°.
    const forward=[-1,0,0], thumb=[0,-1,0];
    across=add(thumb,mul(add(forward,forearm),-dot(thumb,forearm)/Math.max(.001,1+dot(forward,forearm))));
    if (shaft) {
      across=add(across,mul(shaft,1.15*(1-crossing)*dot(shaft,across)));
      // Rotate into the grip without folding the wrist to fit a steep shaft.
      const tilt=dot(shaft,forearm);
      aim=unit(sub(forearm,mul(sub(shaft,mul(forearm,tilt)),.62*tilt*(1-crossing))));
    } else if (dip) aim=unit(add(forearm,mul(dip,.73)));
  }
  const fingers=direction(hand.value,[0,0,1]);
  const swing=dot(fingers,aim)<-.999999 ? [...direction(hand.value,[1,0,0]),0] : between(fingers,aim);
  spin(hand.value,swing,wrist);
  rollGrip(hand.value,wrist,aim,across);
}

// A seated turn goes around the free side of the seat. Use the same signed
// route for the pelvis, shoulders and gaze instead of interpolating three
// near-180 degree rotations along independently chosen shortest paths.
function starterBody(actor, s, turn, knee) {
  const power=clampUnit(s.pullPower ?? 0), t=s.time;
  const weak=s.clip==='P2.weakPull', tension=.54*power;
  const tug=weak || s.clip==='P2.pull' || s.clip==='P2.restart';
  const reach=windowEase(turn,.67,1);
  const yank=reach*(tug ? (tension+(weak ? .09 : 1-tension)*motion.yank(t))*motion.returnGrip(t)
    : s.clip==='P2.ready' ? tension : 0);
  const pivot=joint(actor,'Hips');
  const pelvis=windowEase(turn,.06,.94), chest=windowEase(turn,.03,.92);
  const yawToStern=(part,offset) => {
    const facing=direction(actor.parts.get(part).value,[0,-1,0]);
    const yaw=Math.atan2(facing[1],facing[0]);
    return (yaw>0 ? 0 : -2*Math.PI)-yaw+offset*rad;
  };
  const hips=pelvis*yawToStern('Hips',14);
  const shoulders=chest*yawToStern('Spine.5',4-19*yank);
  const gaze=windowEase(turn,0,.86)*yawToStern('Head',-4);
  const rotate=a=>[0,0,Math.sin(a/2),Math.cos(a/2)];
  const lower=rotate(hips), upper=rotate(shoulders);
  for (const part of actor.tracks) if (part.value[7])
    spin(part.value,part.layer==='legs'||part.name==='Hips' ? lower : upper,pivot);
  actor.torso+=shoulders;
  // Slide from the forward lip to the aft lip and unweight the seat mid-turn.
  const lift=Math.sin(Math.PI*pelvis);
  moveActor(actor,[(knee ? -.07 : .42)*pelvis,.09*lift,.18*lift]);
  // The seated idle clip swings the feet. Plant them in succession as the
  // body turns, keeping the right shin free when the passenger holds it.
  for (const side of ['R','L']) {
    if (side==='R' && knee) continue;
    const chain=['Thigh','Shin','Foot'].map(name=>actor.parts.get(name+'.'+side));
    const planted=side==='R' ? [4.16,-.46,.45] : [3.8,.71,.48];
    const weight=side==='R' ? windowEase(turn,.56,.8) : windowEase(turn,.67,.86);
    const target=lerp(joint(actor,'Foot.'+side),planted,weight);
    if (weight) reachTarget(...chain,withinReach(...chain,target));
  }
  leanBody(actor,[reach*(.21-.56*yank),-.045*reach]);
  const neck=joint(actor,'Head');
  const head=actor.parts.get('Head').value;
  const goal=unit([1,-.07,-.56+.32*yank]);
  const aim=rotate(gaze-shoulders);
  for (const p of actor.tracks) if (p.name.startsWith('Head') && p.value[7]) spin(p.value,aim,neck);
  const pitch=between(direction(head,[0,-1,0]),goal,reach);
  for (const p of actor.tracks) if (p.name.startsWith('Head') && p.value[7]) spin(p.value,pitch,neck);
  return {reach,yank};
}

function starterHands(actor, {reach,yank}, turn) {
  // Facing +X puts the right shoulder on -Y. Draw the handle back beside
  // the lower ribs, lead with the elbow and brace the other hand on its knee.
  const hold=windowEase(turn,.03,.22), sweep=windowEase(turn,.45,.99);
  const right=[4.24-.64*yank,-.16-.5*yank,1.54+.76*yank];
  const left=add(joint(actor,'Shin.L'),[.075,.105,.20]);
  for (const side of ['R','L']) {
    const h=actor.hands[side].find(p=>p.value[7]);
    const grip=side==='R';
    const start=transform(h.value,h.pivot);
    const target=lerp(start,grip ? right : left,sweep);
    target[2]+=.28*Math.sin(Math.PI*sweep);
    const hint=lerp(elbow(actor,side),grip ? [-.92,-.19-.49*yank,-.8+.83*yank] : [-.46,.8,-.5],sweep);
    gripHand(actor,side,grip || hold<.5,target,hint);
  }
  const cord=actor.parts.get('prop|Giật máy mẫu').value;
  if (reach>.93) cord.set(identity);
  else cord.fill(0,7);
  actor.grab=1-hold;
}

function fittings(stage, driver, guest, engine, crash, gameplay) {
  const motor = stage.get('motor')?.[0], bow = stage.get('bow')?.[0];
  if (!motor || !bow) return;
  const handle = driver.parts.get('prop|Tay ga mẫu').value;
  const pull = driver.parts.get('prop|Giật máy mẫu').value;
  if (stage.has('link')) {
    const grab = driver.grab ?? 0, holding = grab > 0 && !(crash > .19);
    // Positive steering points the grip to the helmsman's right (+Y).
    // Its pin stays on the lever while the shaft turns at half the angle.
    const pin = [3.26,-.82,1.54+.2*(1-engine.depth)];
    // When let go, the tiller settles beside the seat, clear of the elbow.
    if (gameplay) pin[2]-=.36*windowEase(driver.turn,.14,.66);
    handle.set(identity);
    handle[0] = -.39;
    yaw(handle,-engine.angle*rad);
    move(handle,pin);
    // On impact, release the hands while retaining the lever on the stern.
    if (crash > 0) {
      pitchAt(handle,0,0,2*Math.atan2(motor[4],motor[6]));
      move(handle,motor);
    }
    if (holding) for (const side of ['L','R']) {
      const hand = driver.hands[side].find(h => h.value[7]);
      if (side === 'R' && !hand.name.includes('Nắm')) continue;
      const target = side === 'L' ? transform(handle,[0,0,0]) :
        add(joint(driver,'Shin.R'),[.08,-.11,.18]);
      // Ease between the free hand and the lever while a clip fades in or out.
      const palm = transform(hand.value,hand.pivot);
      reachTarget(driver.parts.get('Arm.'+side),driver.parts.get('Forearm.'+side),hand,
        lerp(palm,target,grab),mul(elbow(driver,side),grab));
    }
  }
  const attach = (id, visible, a, b) => {
    for (const v of stage.get(id) ?? []) {
      if (!visible) v.fill(0,7);
      else if (b) beam(v,a,b);
      else v.set(a);
    }
  };
  const tip = transform(handle,[.39,0,0]);
  attach('link',handle[7],tip,transform(motor,[4.85,-.39,1.25]));
  attach('joint',handle[7],tip);
  if (gameplay) {
    const across=[Math.cos(driver.torso),Math.sin(driver.torso),0];
    alignPalm(driver,'R',{across:driver.cranking ? lerp(across,[-.5,1,.12],windowEase(driver.turn,.69,1)) : across});
    alignPalm(driver,'L',{across});
  }
  if (pull[7]) {
    const hand = driver.hands.R.find(h => h.value[7]);
    const wrist=transform(hand.value,hand.pivot);
    beam(pull,wrist,transform(motor,[4.48,0,1.29]),-1.89);
    if (driver.cranking) {
      // Let the T-handle roll freely on the cord, then take the small
      // remaining tilt in the wrist so the bar lies across the fingers.
      const across=direction(hand.value,[1,0,0]);
      rollGrip(pull,wrist,direction(pull,[0,0,1]),across);
      spin(hand.value,between(across,direction(pull,[1,0,0])),wrist);
    }
  }
  // Older packs still carry the rope crane. The guest holds the boat itself.
  attach('mast',0);
  attach('boom',0);
}

function overboard(v, role, t) {
  if (role === 'NPC') {
    v[0] -= 0.74 * windowEase(t, 0, 1.05);
    v[1] -= 1.85 * windowEase(t, 0, 1.2);
    return;
  }
  const s = Math.max(0, t - (role === 'P2' ? 0.12 : 0));
  const fling = windowEase(s, 0, 1.08);
  const bob = windowEase(s, 1.9, 2.58);
  pitchAt(v, seats[role][0], 1.55, -0.39 * Math.sin(fling * Math.PI) + bob * 0.1 * Math.sin(4*s));
  v[0] -= (role === 'P1' ? 1.10 : 1.35) * fling;
  v[1] -= 3.05 * fling;
  v[2] += 0.63 * Math.sin(Math.PI * Math.min(1, s / 0.79)) - 4.75 * windowEase(s, 0.42, 1.24)
    + bob * (1.96 + 0.11 * Math.sin(5*s));
}

function mix(out, a, b, k, pivot) {
  if (!a[7] || !b[7]) {
    out.set(k < 0.5 ? a : b);
    return;
  }
  // Interpolate joint positions, not just skin-matrix translations. This
  // keeps a hand fixed while the rest of the body rotates around its grip.
  const point = pivot && lerp(transform(a,pivot),transform(b,pivot),k);
  const flip = a[3]*b[3] + a[4]*b[4] + a[5]*b[5] + a[6]*b[6] < 0 ? -1 : 1;
  for (let i = 0; i < 10; i++) {
    if (i === 7 && a[i]*b[i] < 0) {
      out[i] = k < .5 ? a[i] : b[i];
      continue;
    }
    const sign = i >= 3 && i <= 6 ? flip : 1;
    out[i] = a[i] + k * (b[i] * sign - a[i]);
  }
  const len = Math.hypot(out[3], out[4], out[5], out[6]);
  for (let i = 3; i <= 6; i++) out[i] /= len;
  if (point) move(out, sub(point, transform(out,pivot)));
}

function frame(clip, time) {
  const { times, duration, loop, tracks } = clip;
  const t = loop ? time % duration : Math.min(duration, time);
  let i = 0;
  while (i + 1 < times.length && times[i + 1] <= t + 1e-7) i++;
  const k = i + 1 === times.length ? 0 : (t - times[i]) / (times[i + 1] - times[i]);
  return { tracks, i: 10 * i, k };
}

function sample(dst, f, name, pivot, hands) {
  const { tracks, i, k } = f;
  const src = tracks[name];
  const a = src.subarray(i, i + 10);
  // Face/prop switches are STEP curves. No shrinking eyes between poses.
  if (k > 0 && a[7] && !src[i+17] && name.startsWith('Hand.')) {
    const next = hands[name[5]].find(t => tracks[t.name][i+17]);
    mix(dst, a, tracks[next.name].subarray(i+10, i+20), k, pivot);
  } else if (k <= 0 || !a[7] || !src[i + 17]) dst.set(a);
  else mix(dst, a, src.subarray(i + 10, i + 20), k, pivot);
}

function layerFor(name) {
  if (/^(Thigh|Shin|Foot)\./.test(name)) return 'legs';
  if (/^(Arm|Forearm|Hand)\.|^prop\|(Tay ga|Giật máy)/.test(name)) return 'arms';
  return '';
}

function prependRotation(v, [x,y,z,w]) {
  const [i,j,k,r] = v.subarray(3,7);
  v[3] = w*i+x*r+y*k-z*j;
  v[4] = w*j+y*r+z*i-x*k;
  v[5] = w*k+z*r+x*j-y*i;
  v[6] = w*r-x*i-y*j-z*k;
}

// Tracks are armature-space skin matrices. Convert the overlay back to
// chest-local space first, or the arms keep the other clip's shoulder pose.
function mountArms(actor, arms) {
  const chest = actor.parts.get('Spine.5');
  const source = new Float32Array(10);
  sample(source, arms, chest.name, chest.pivot);
  const delta = new Float32Array(chest.value);
  delta.set([-source[3],-source[4],-source[5],source[6]], 3);
  prependRotation(delta, chest.value.subarray(3,7));
  for (const { layer, value } of actor.tracks) {
    if (layer !== 'arms' || !value[7]) continue;
    value.set(transform(delta,sub([value[0],value[1],value[2]],source)));
    prependRotation(value,delta.subarray(3,7));
  }
}

function joint(actor, name) {
  const part = actor.parts.get(name);
  return transform(part.value, part.pivot);
}

function moveActor(actor, delta) {
  for (const part of actor.tracks) move(part.value, delta);
}

function seated(actor, s, knee, crash) {
  const { role } = actor;
  const pulling = ['P2.ready', 'P2.pull', 'P2.weakPull'].includes(s.clip);
  const base = knee && role === 'P2' ? [3.51,.1,-.28] : [...seats[role]];
  if (pulling) base[2] += .36;
  const torso = actor.pilot ? {P1:-74,NPC:-81,P2:pulling ? -38 : -82}[role] + (knee && role === 'P2' ? 27 : 0) :
    { P1: -37, NPC: -23, P2: knee ? 0 : -29 }[role];
  actor.torso = torso*rad;
  const hip = pulling ? torso : role === 'P2' && knee ? -24 : -88;
  for (const { name, layer, value } of actor.tracks) {
    yaw(value, rad * (name === 'Hips' || layer === 'legs' ? hip : torso));
    move(value, base);
    if (crash > 0) overboard(value, role, crash);
  }
  if (knee && role === 'P2') {
    // The helmsman's left boot braces inside the stern. Its mate stays
    // free to tuck with the guest hanging on to the right shin.
    const p = name => actor.parts.get(name + '.L');
    const [x,y,z] = joint(actor,'Foot.L');
    reachTarget(p('Thigh'),p('Shin'),p('Foot'),
      [Math.max(3.96,x),Math.max(-.414,y),Math.max(.45,z)]);
  }
  if (pulling) for (const side of ['L','R']) {
    const p = name => actor.parts.get(name+'.'+side);
    const [x,y,z] = joint(actor,'Foot.'+side);
    if (z<.45) reachTarget(p('Thigh'),p('Shin'),p('Foot'),[x,y,.45]);
  }
  if (role === 'P1' && !(crash > .4)) {
    for (const [side,dy] of [['L',.219],['R',-.238]]) {
      const p = name => actor.parts.get(name+'.'+side);
      const [x,y,z] = joint(actor,'Foot.'+side);
      reachTarget(p('Thigh'),p('Shin'),p('Foot'),[x,y+dy,z]);
    }
  }
  if (role === 'NPC') for (const side of ['L','R']) {
    const p=name=>actor.parts.get(name+'.'+side);
    const [x,y,z]=joint(actor,'Foot.'+side);
    if (x>-.31) reachTarget(p('Thigh'),p('Shin'),p('Foot'),
      withinReach(p('Thigh'),p('Shin'),p('Foot'),[-.31,y,z]));
  }
}

// Profile of the gold gunwale in skiff.py, including the rise of the stern.
// The vehicle Y axis points to port, while Blender Y points to starboard.
function rimPoint(x, sign) {
  const u=Math.abs(x)/6.05, taper=x<0 ? .954 : .5;
  const w=1.21*(1-taper*u**3.6), rise=(x<0 ? .77 : .34)*u**4;
  const slope=-Math.sign(x)*1.21*taper*3.6*u**2.6/6.05;
  const angle=(sign<0 ? -Math.PI : 0)+Math.atan(sign*slope);
  // The seat ends and lashing occupy the inside edge of the trim. Cup the
  // outside of the same board while passing each of these three obstacles.
  const beyond=(a,b)=>windowEase(x,a-.115,a)*(1-windowEase(x,b,b+.115));
  const clearance=.092*beyond(-.19,.705)+.132*beyond(2.86,3.74)+.115*beyond(4.69,5.28);
  return { point:[x,sign*(w-.073+clearance),.627+rise], angle };
}

function rimGrip(pose,sign,progress,climbing) {
  // From the stern, move the bow-side hand first, then draw the other
  // hand up to it. One fist is always planted while its mate clears the rim.
  const phase=pose===2 ? 6*clampUnit((progress-.08)/1.57) : 0;
  const step=Math.floor(phase), cycle=phase-step;
  const [a,b]=rimStations[pose].map((x,i)=>{
    const swing=windowEase(cycle,.5*i,.5*i+.5);
    const at=x+(rimStations[1][i]-x)*(step+swing)/6;
    const hand=rimPoint(at,sign);
    if (climbing) hand.point[2]+=.24*Math.sin(Math.PI*swing);
    return hand;
  });
  const angle=(a.angle+b.angle)/2;
  const out=[-Math.sin(angle),Math.cos(angle),0];
  return { R:sign<0 ? b : a, L:sign<0 ? a : b, sign, angle, out,
    center:lerp(a.point,b.point,.5) };
}

function rimElbow(rim,side) {
  const spread=side==='L' ? 1 : -1;
  return add(mul(rim.out,.42),[spread*Math.cos(rim.angle),spread*Math.sin(rim.angle),-.66]);
}

// Grip centre and wrist are distinct. The knuckles roll over the trim,
// while the bracelet ends on the water side of the closed hand.
function reachRim(upper,lower,palm,rim,side,point,weight) {
  const angle=rim[side].angle;
  const inset=mul([-Math.sin(angle),Math.cos(angle),0],.11*weight);
  reachTarget(upper,lower,palm,add(point,inset),mul(rimElbow(rim,side),weight));
  move(palm.value,mul(inset,-1));
}

function gripRim(actor,s,rim,force,climb) {
  const lift=windowEase(climb,.06,.94);
  const letGo=windowEase(climb,.90,1.23);
  const board=windowEase(climb,.94,1.69);
  const turn=windowEase(climb,1.04,1.77);
  const settle=windowEase(climb,2.19,2.95);
  const shouldersAxis=sub(joint(actor,'Arm.L'),joint(actor,'Arm.R'));
  const align=s.clip==='NPC.climb' ? Math.atan2(shouldersAxis[1],shouldersAxis[0]) : 0;
  const angle=(rim.angle-align)*(1-turn)-Math.PI/2*turn;
  const head=joint(actor,'Head');
  const hips=joint(actor,'Hips');
  const glance=rim.sign*((!s.anchor && s.clip==='NPC.grip1' ? .28 : .78)+.12*Math.sin(Math.PI*s.time))*(1-lift);
  for (const {name,value,layer} of actor.tracks) {
    if (name.startsWith('Head')) {
      move(value,mul(head,-1));
      yaw(value,glance);
      move(value,head);
    } else if (layer==='legs' || name==='Hips') {
      move(value,mul(hips,-1));
      roll(value,(.69+.35*windowEase(rim.center[0],2,4))*(1-lift));
      move(value,hips);
    }
    const seatedYaw=layer==='legs' || name==='Hips' ? -88 : actor.pilot ? -81 : -23;
    yaw(value,angle+(seatedYaw*rad-angle)*settle);
  }
  // The authored clip is the pose at rest. Everything beyond it comes from the
  // forces: turn the body from its resting line to the line it is pulled along.
  const dir=force ? unit(lerp(force.dir,force.rest,lift)) : null;
  const pull=dir ? windowEase(Math.acos(Math.min(1,dot(dir,force.rest))),.1,1) : 0;
  if (dir) {
    const turn=between(force.rest,dir), pivot=lerp(joint(actor,'Arm.R'),joint(actor,'Arm.L'),.5);
    for (const { value } of actor.tracks) if (value[7]) spin(value,turn,pivot);
    const trail=between(dir,unit(lerp(force.legs,force.rest,lift))), waist=joint(actor,'Hips');
    const neck=joint(actor,'Head'), look=between(dir,force.rest,.45);
    for (const { name, layer, value } of actor.tracks) if (value[7]) {
      if (layer==='legs' || name==='Hips') spin(value,trail,waist);
      if (name.startsWith('Head')) spin(value,look,neck);
    }
  }
  const shoulders=lerp(joint(actor,'Arm.R'),joint(actor,'Arm.L'),.5);
  const bob=.04*Math.sin(2*Math.PI*s.time);
  const up=.075+bob*(1-lift)+.55*lift;
  const center=add(rim.center,[0,0,up]);
  // Move the torso towards the gunwale as both elbows bend. Project the
  // two shoulder-to-wrist distances onto the reachable arm spheres.
  let offset=.738-.39*lift;
  for (const side of ['L','R']) {
    const d=sub(add(center,sub(joint(actor,'Arm.'+side),shoulders)),rim[side].point);
    const along=dot(d,rim.out);
    const perpendicular=dot(d,d)-along*along;
    offset=Math.min(offset,Math.sqrt(Math.max(0,.884**2-perpendicular))-along);
  }
  const destination=add(center,mul(rim.out,offset));
  if (pull>0) {
    // Under load both arms straighten along the pull, but the chest stays
    // outside the hull however far aft the body is swept.
    const far=at=>['L','R'].some(side=>Math.hypot(...sub(add(at,
      sub(joint(actor,'Arm.'+side),shoulders)),rim[side].point))>.884);
    const o=dot(dir,rim.out), along=sub(dir,add(mul(rim.out,o),[0,0,dir[2]]));
    const line=unit(add(add(mul(rim.out,Math.max(.8,o)),mul(along,.6)),[0,0,.5*dir[2]]));
    let r=.88;
    while (r>.1 && far(add(rim.center,mul(line,r)))) r-=.01;
    const loaded=add(rim.center,mul(line,r));
    for (let i=0;i<3;i++) destination[i]+=(loaded[i]-destination[i])*pull;
    // A point between two reachable ones can still be too far for one arm.
    for (let i=0;i<40 && far(destination);i++)
      for (let j=0;j<3;j++) destination[j]+=(rim.center[j]-destination[j])*.02;
  }
  if (climb>0) {
    // Pull up before crossing, turn inboard and return to the centre seat.
    const travel=windowEase(climb,1.08,2.55);
    const cross=windowEase(climb,1.88,2.67);
    destination[0]+=(seats.NPC[0]-destination[0])*travel;
    destination[1]+=(rim.sign*1.89-destination[1])*board;
    destination[1]*=1-cross;
    destination[2]+=(2.61-destination[2])*board;
    const seat=add(shoulders,seats.NPC);
    for(let i=0;i<3;i++) destination[i]+=(seat[i]-destination[i])*settle;
  }
  moveActor(actor,sub(destination,shoulders));
  // Kicking feet slide along the planks instead of through them.
  if (climb===0) for (const side of ['L','R']) {
    const p=name=>actor.parts.get(name+'.'+side), at=joint(actor,'Foot.'+side);
    const inside=.5-dot(sub(at,rim.center),rim.out);
    if (inside>0) reachTarget(p('Thigh'),p('Shin'),p('Foot'),
      withinReach(p('Thigh'),p('Shin'),p('Foot'),add(at,mul(rim.out,inside))));
  }
  const tuck=windowEase(climb,1.01,1.35)*(1-windowEase(climb,2.41,2.72));
  if (tuck>0) for (const side of ['L','R']) {
    const p=name=>actor.parts.get(name+'.'+side);
    const [x,y,z]=joint(actor,'Foot.'+side);
    reachTarget(p('Thigh'),p('Shin'),p('Foot'),[x,y,z+.265*tuck]);
  }
  if (letGo>=1) return;
  for (const side of ['R','L']) {
    const palm=actor.parts.get('Hand.'+side+'|Nắm.'+side);
    const original=actor.hands[side].find(h=>h.value[7]);
    const lock=new Float32Array(identity);
    roll(lock,18*rad);
    yaw(lock,rim[side].angle);
    move(lock,sub(rim[side].point,transform(lock,palm.pivot)));
    mix(palm.value,lock,original.value,letGo,palm.pivot);
    if (original!==palm) original.value.fill(0,7);
    const upper=actor.parts.get('Arm.'+side), lower=actor.parts.get('Forearm.'+side);
    const release=joint(actor,palm.name);
    release[2]+=.40*Math.sin(Math.PI*letGo);
    const start=joint(actor,upper.name), reach=sub(release,start);
    const distance=Math.hypot(...reach);
    const wrist=add(start,mul(reach,Math.min(1,.899/Math.max(.001,distance))));
    reachRim(upper,lower,palm,rim,side,wrist,1-letGo);
  }
}

function hanging(actor, shin) {
  const hips = joint(actor,'Hips');
  for (const { name, layer, value } of actor.tracks) {
    if (name === 'Hips' || layer === 'legs') {
      move(value, mul(hips,-1));
      yaw(value, rad * -56.32);
      move(value, hips);
    }
    if (name.startsWith('Head')) pitchAt(value, .3, 2.22, -.23);
    move(value, kneeSeat);
  }
  // Keep the shoulder within reach even with the knee at maximum tuck.
  const shoulder = joint(actor, 'Arm.R');
  const delta = sub(shin.R, shoulder);
  const d = Math.hypot(...delta);
  if (d > .896) moveActor(actor, mul(delta, 1 - .896 / d));
  holdKnee(actor, 'R', shin.R);
  holdKnee(actor, 'L', shin.L);
  // As the hip descends, bring the shoes forward along the pelvis axis.
  // Lifting a shoe straight through the hip would reverse the knee pole.
  const pelvis=actor.parts.get('Hips').value;
  const forward=sub(transform(pelvis,[0,-1,0]),pelvis);
  for (const side of ['R','L']) {
    const p = name => actor.parts.get(name+'.'+side);
    const [x,y,z] = joint(actor,'Foot.'+side);
    const hip=joint(actor,'Thigh.'+side);
    // Allow a little more clearance for the toe while the shoe tips down.
    const floor=.54+.02*windowEase(hip[2],.67,.78);
    if (z>=floor) continue;
    const tuck=windowEase(floor-z,0,.27);
    const aim=add(hip,mul(forward,.19));
    const target=lerp([x,y,floor],[aim[0],aim[1],floor],tuck);
    const pole=mul(add(mul(forward,.3),[0,0,.22]),tuck);
    reachTarget(p('Thigh'),p('Shin'),p('Foot'),target,pole);
    const shoe=p('Foot').value;
    const up=unit(sub(transform(shoe,[0,0,1]),shoe));
    spin(shoe,between(up,[0,0,1],.48*tuck),target);
  }
}

function kneeTargets(driver) {
  const a = joint(driver,'Shin.R'), b = joint(driver,'Foot.R');
  return { R: add(lerp(a,b,.17),[-.125,-.17,0]), L: add(lerp(a,b,.44),[.055,-.17,0]) };
}

function positionGuest(actor, s, pose, top, driver, crash, world) {
  actor.rim=null;
  if ((top || s.clip==='NPC.climb') && rimStations[pose]) {
    const climb=s.clip==='NPC.climb' ? s.time : 0;
    // A shock can interrupt the climb. Put the moving hand down at its
    // current station, then resume from the retained progress at the dock.
    actor.rim=rimGrip(pose,s.anchor?.y<0 ? 1 : -1,climb || s.climb || 0,climb>0);
    const { dt, boat, wind, felt, cut }=world;
    if (cut || (!actor.hold && actor.began)) actor.tether.reset(actor.rim.out);
    // A cut into the middle of a gust shows the settled pose.
    for (let i=0;cut && i<90;i++) actor.tether.step(1/60,actor.rim.out,boat,wind,felt);
    actor.force=actor.tether.step(dt,actor.rim.out,boat,wind,felt);
    gripRim(actor,s,actor.rim,actor.force,pose===2 ? Math.max(0,climb-1.65)*3/1.35 : climb);
    return;
  }
  if (top) {
    const shin = kneeTargets(driver);
    hanging(actor, shin);
    return shin;
  } else if (s.clip === 'NPC.climb') {
    const k = windowEase(s.time, .15, 2.9);
    const seat = lerp(kneeSeat, seats.NPC, k);
    for (const { name, layer, value } of actor.tracks) {
      const lower = name === 'Hips' || layer === 'legs';
      yaw(value, rad * (k * (lower ? -88 : actor.pilot ? -81 : -23) + (lower ? -56.32*(1-k) : 0)));
      move(value, seat);
    }
  } else if (s.clip === 'NPC.fall' || s.clip === 'NPC.quit') {
    if (crash > 0) {
      const turn = windowEase(s.time,0,.51);
      for (const {value} of actor.tracks) {
        if (actor.pilot) {
          yaw(value,rad*(-81+88*turn));
          move(value,[.03-2.18*turn,-1.69*windowEase(s.time,0,.34),.12+.23*Math.sin(Math.PI*turn)]);
        } else {
          move(value,[.2,-1.65*windowEase(s.time,0,.28),-.14]);
          overboard(value,'NPC',crash);
        }
      }
      return;
    }
    // The clip supplies the tumble. The path is a real throw: it starts at
    // the point and speed of release, then gravity and the river take over.
    if (!actor.drop || actor.drop.time > s.time+1e-6) actor.drop=launch(actor,world.boat);
    const drop=actor.drop;
    for (const { value } of actor.tracks) yaw(value,drop.yaw);
    let step=drop.path.step(0,world.boat);
    while (drop.time < s.time-1e-6) {
      const h=Math.min(1/60,s.time-drop.time);
      step=drop.path.step(h,world.boat);
      drop.time+=h;
    }
    const at=mul(step.position,2.2);
    moveActor(actor,sub(at,joint(actor,'Hips')));
    // Carry the outgoing pose along, or the fade would drag him backwards.
    const moved=sub(at,drop.last);
    for (const { from } of actor.tracks) if (from[7]) move(from,moved);
    drop.last=at;
  } else seated(actor, s, false, crash);
}

// Khoa's shirt, as an upright ellipse in the frame of his upper spine.
const TRUNK = { x:-.03, y:-.12, rx:.58, ry:.54, low:.95, high:1.95 };

/** Loose hands slide over the shirt instead of sinking into it. */
function clearChest(actor) {
  const chest=actor.parts.get('Spine.5').value;
  for (const side of ['L','R']) {
    const palm=actor.hands[side].find(h=>h.value[7]), upper=actor.parts.get('Arm.'+side);
    const at=inside(chest,transform(palm.value,palm.pivot)), [x,y,z]=[at[0]-TRUNK.x,at[1]-TRUNK.y,at[2]];
    if (z<TRUNK.low || z>TRUNK.high) continue;
    const r=Math.hypot(x/TRUNK.rx,y/TRUNK.ry);
    if (r>=1) continue;
    const soft=Math.min(1,(z-TRUNK.low)/.2,(TRUNK.high-z)/.2), s=1+(1/Math.max(r,.15)-1)*soft;
    const lower=actor.parts.get('Forearm.'+side);
    reachTarget(upper,lower,palm,withinReach(upper,lower,palm,transform(chest,[x*s+TRUNK.x,y*s+TRUNK.y,at[2]])));
  }
}

// Open fingers point along +Z on the source mesh. When the forearm turns
// to grab the rail, let the fingers follow, without moving the hand pivot.
function followWrist(actor) {
  for (const side of ['L','R']) {
    const palm=actor.hands[side].find(h=>h.value[7]);
    if (palm.name.includes('Nắm')) continue;
    const lower=actor.parts.get('Forearm.'+side).value;
    const fingers=unit(sub(transform(palm.value,[0,0,1]),palm.value));
    const arm=unit(sub(transform(lower,[0,0,-1]),lower));
    const bend=Math.acos(Math.min(1,Math.max(-1,dot(fingers,arm))));
    const excess=bend-74*rad;
    if (excess<=0) continue;
    const axis=unit(cross(fingers,arm));
    spin(palm.value,[...mul(axis,Math.sin(excess/2)),Math.cos(excess/2)],transform(palm.value,palm.pivot));
  }
}

/** Leave from the hands' last pull, or from the seat when thrown straight off it. */
function launch(actor, boat) {
  const r=actor.release;
  const start=r?.at ?? add(seats.NPC,[0,0,.98]);
  const [dx,dy]=boat?.delta ?? [0,0], thrown=Math.hypot(dx,dy)>=1.2;
  const side=r?.side ?? (thrown && Math.abs(dy)>.5 ? Math.sign(dy) : -1);
  const speed=r?.velocity ?? [thrown ? Math.max(-2.2,Math.min(2.2,dx)) : -.9,side*2.3,3];
  return { path:createDrop(mul(start,1/2.2),speed,side), last:start, time:0,
    yaw:r?.yaw ?? (actor.pilot ? -81 : -23)*rad };
}

/** Sway the upper body over a planted pelvis. The head stays more level. */
function leanBody(actor, [x,y], undo=false) {
  const q=unit4([-y/2,x/2,0,1]), level=unit4([y/5,-x/5,0,1]);
  const field=undo ? 'from' : 'value';
  if (!undo) actor.lean={ at:joint(actor,'Hips'), x, y };
  const at=actor.lean.at, neck=actor.parts.get('Head');
  const body=turn=>{
    for (const p of actor.tracks) if (p.layer!=='legs' && p.name!=='Hips' && p[field][7]) spin(p[field],turn,at);
  };
  const head=turn=>{
    const pivot=transform(neck[field],neck.pivot);
    for (const p of actor.tracks) if (p.name.startsWith('Head') && p[field][7]) spin(p[field],turn,pivot);
  };
  if (undo) { head(inverse(level)); body(inverse(q)); }
  else { body(q); head(level); }
}

/** A point carried in the frame of a moving part. */
const inside = (v, p) => transform(new Float32Array([0,0,0,...inverse([v[3],v[4],v[5],v[6]]),1,1,1]),sub(p,[v[0],v[1],v[2]]));

/** Swing a free arm around its own shoulder, whatever the trunk is doing. */
function armSwing(actor, side, old, next) {
  const chest=actor.parts.get('Spine.5'), upper=actor.parts.get('Arm.'+side), lower=actor.parts.get('Forearm.'+side);
  const at=(part,key,pivot)=>inside(chest[key],transform(part[key],pivot));
  const way=key=>{
    const hand=key==='from' ? old : next, root=at(upper,key,upper.pivot);
    return { root, palm:sub(at(hand,key,hand.pivot),root), bend:sub(at(lower,key,lower.pivot),root) };
  };
  const a=way('from'), b=way('value');
  const arc=(x,y,k)=>{
    const m=Math.hypot(...x), n=Math.hypot(...y), u=unit(x), v=unit(y);
    const c=Math.max(-1,Math.min(1,dot(u,v))), angle=Math.acos(c);
    // Opposite directions have no shortest way round, so go past the front.
    const past=c<-.98 ? [0,-1,0] : v, via=unit(sub(past,mul(u,dot(u,past))));
    return mul(add(mul(u,Math.cos(angle*k)),mul(via,Math.sin(angle*k))),m+(n-m)*k);
  };
  return k=>{
    const root=lerp(a.root,b.root,k), palm=add(root,arc(a.palm,b.palm,k));
    let bend=arc(a.bend,b.bend,k);
    if (actor.anchor===3) {
      // The two elbows cross the shoulder-to-wrist axis when letting go
      // of P2. Carry their bend directions into one plane before turning.
      const axis=unit(sub(palm,root));
      const pole=pose=>{
        const reach=unit(pose.palm);
        const v=unit(sub(pose.bend,mul(reach,dot(reach,pose.bend))));
        return transform(new Float32Array([0,0,0,...between(reach,axis),1,1,1]),v);
      };
      const u=pole(a), v=pole(b);
      const turn=k*Math.atan2(dot(axis,cross(u,v)),dot(u,v));
      bend=add(mul(u,Math.cos(turn)),mul(cross(axis,u),Math.sin(turn)));
    }
    return { palm:transform(chest.value,palm),
      bend:sub(transform(chest.value,add(root,bend)),transform(chest.value,root)) };
  };
}

// Move one fist at a time from the moving shin to the gunwale. The shoulders
// must stay inside the reach of both arms while the hips roll over the wood.
function passToRim(actor, k, shin, palms) {
  const rim=actor.rim, p=name=>actor.parts.get(name);
  const targets=['R','L'].map(side=>{
    const grip=side==='R' ? windowEase(k,0,.4) : windowEase(k,.4,.88);
    const contact=lerp(shin[side],rim[side].point,grip);
    contact[2]+=.32*Math.sin(Math.PI*grip);
    const angle=rim[side].angle;
    const cuff=mul([-Math.sin(angle),Math.cos(angle),0],.11*grip);
    return {side,grip,contact,wrist:add(contact,cuff)};
  });
  const mid=lerp(joint(actor,'Arm.R'),joint(actor,'Arm.L'),.5);
  const arc=Math.sin(Math.PI*k);
  const tuck=windowEase(k,0,.06)*(1-windowEase(k,.34,.58));
  const tilt=rim.sign*(1.135*arc+.20*tuck);
  const turn=[Math.sin(tilt/2),0,0,Math.cos(tilt/2)];
  for (const t of actor.tracks) if (t.value[7]) spin(t.value,turn,mid);
  let moveBy=[0,0,.35*arc];
  for (let i=0;i<5;i++) for (const {side,wrist} of targets) {
    const delta=sub(wrist,add(joint(actor,'Arm.'+side),moveBy));
    const d=Math.hypot(...delta);
    if (d>.895) moveBy=add(moveBy,mul(delta,1-.895/d));
  }
  // Transfer the load gradually. Snapping the shoulders into range on
  // the first frame pushes the planted foot through the deck.
  moveActor(actor,mul(moveBy,windowEase(k,0,.05)));
  if (tuck>0) for (const side of ['R','L']) {
    const leg=[p('Thigh.'+side),p('Shin.'+side),p('Foot.'+side)];
    const foot=add(joint(actor,'Foot.'+side),[0,0,.27*tuck]);
    reachTarget(...leg,withinReach(...leg,foot));
  }
  for (const {side,grip,contact} of targets)
    reachRim(p('Arm.'+side),p('Forearm.'+side),palms[side],rim,side,contact,grip);
}

function blendPose(actor, k, kneeGrip, transfer) {
  const palms = {}, swings = {};
  for (const side of ['R','L']) {
    const hands = actor.hands[side];
    const old = hands.find(t => t.from[7]), next = hands.find(t => t.value[7]);
    if (actor.drop) swings[side] = armSwing(actor,side,old,next);
    // A palm changes shape on one frame, but its position must keep moving.
    const active = k < .5 ? old : next;
    mix(active.value, old.from, next.value, k, next.pivot);
    for (const other of hands) if (other !== active) other.value.fill(0,7);
    palms[side] = active;
  }
  const sockets = ['Arm.L','Arm.R','Thigh.L','Thigh.R'].map(name => {
    const limb = actor.parts.get(name), root = actor.parts.get(name[0]==='A' ? 'Spine.5' : 'Hips');
    const slack = key => sub(transform(limb[key],limb.pivot),transform(root[key],limb.pivot));
    return { limb, root, slack: lerp(slack('from'),slack('value'),k) };
  });
  for (const { name, value, from, pivot } of actor.tracks) {
    if (!name.startsWith('Hand.')) mix(value, from, value, k, pivot);
  }
  // Blending two torso turns shortens the path between them. Keep every limb
  // in its socket instead of letting it take that shortcut on its own.
  for (const { limb, root, slack } of sockets) if (limb.value[7] && root.value[7])
    move(limb.value,sub(add(transform(root.value,limb.pivot),slack),transform(limb.value,limb.pivot)));
  // Switching face meshes must not detach the face from the moving head.
  for (const { name, value } of actor.tracks) {
    if (value[7] && name.startsWith('Head|')) value.set(actor.parts.get('Head').value);
  }
  const p = name => actor.parts.get(name);
  for (const side of ['R','L']) {
    const palm = palms[side], foot = p('Foot.'+side);
    const upper=p('Arm.'+side), lower=p('Forearm.'+side), point=transform(palm.value,palm.pivot);
    if (actor.rim && !transfer) reachRim(upper,lower,palm,actor.rim,side,point,actor.hold ? 1 : k);
    else if (swings[side]) {
      const swing=swings[side](k);
      reachTarget(upper,lower,palm,withinReach(upper,lower,palm,swing.palm),mul(swing.bend,4));
    }
    else reachTarget(upper,lower,palm,point);
    const landing = transform(foot.value,foot.pivot);
    if (kneeGrip) {
      const arc = Math.sin(k*Math.PI);
      landing[1] += .34*arc;
      landing[2] += .62*arc;
    }
    if (actor.rim && !actor.hold) landing[2]+=.27*Math.sin(Math.PI*clampUnit(k/.38));
    reachTarget(p('Thigh.'+side), p('Shin.'+side), foot, landing);
  }
  if (transfer) passToRim(actor,k,transfer,palms);
  else if (actor.rim && !actor.hold) {
    const arc=Math.sin(Math.PI*k);
    // Spring up off the bench before moving aft. The soles clear the
    // cushion, the rail and the helmsman's seat before the splash.
    const stern=actor.anchor===2;
    const lag=(stern ? 5.18 : 1.18)*Math.min(k,.127)*(1-windowEase(k,.127,.61));
    moveActor(actor,[-lag,actor.rim.sign*(stern ? 1.44 : .62)*arc,1.48*arc]);
  }
}

export function animator({ meshes, clips, anchors }) {
  const stage = meshes.filter(m => m.role === 'stage');
  const pieces = new Map();
  for (const part of stage) {
    part.pose = new Float32Array(identity);
    if (!pieces.has(part.track)) pieces.set(part.track,[]);
    pieces.get(part.track).push(part.pose);
  }
  // Evaluate the driver first, so the guest can track his current knee.
  const actors = Object.keys(seats).map(role => {
    const parts = new Map();
    for (const m of meshes.filter(m => m.role === role)) {
      if (!parts.has(m.track)) parts.set(m.track, {
        name: m.track, layer: layerFor(m.track), pivot: anchors[role][m.track.split('|')[0]],
        value: new Float32Array(10), from: new Float32Array(10),
      });
      m.pose = parts.get(m.track).value;
    }
    const tracks = [...parts.values()];
    const hands = { L: tracks.filter(t => t.name.startsWith('Hand.L|')),
      R: tracks.filter(t => t.name.startsWith('Hand.R|')) };
    return { role, parts, tracks, hands };
  });
  const driver = actors.find(a => a.role === 'P2');
  const guest = actors.find(a => a.role === 'NPC');
  const rower = actors.find(a => a.role === 'P1');
  const motion = createMotion();
  guest.tether = createTether();
  // Khoa is loose on a bench and sways the most. The other two brace themselves.
  const softness = { P1:{stiff:9.5,damp:.45,gain:.036}, P2:{stiff:9,damp:.42,gain:.034},
    NPC:{stiff:7.8,damp:.33,gain:.05} };
  for (const a of actors) a.sway = createLean(softness[a.role]);
  let phase = 0, last = 0;
  return (state, clock, cut = false, crash = null, boat = null) => {
    const running = ['running','hot','sputter'].includes(state.P2.state) && !(crash > 0);
    if (boat?.phase != null) phase = boat.phase;
    else if (cut) phase = 0;
    else if (running) phase += Math.max(0,clock-last) * 2*Math.PI * (.42 + state.P2.throttle*3.18);
    const dt = cut ? 0 : Math.max(0,Math.min(.1,clock-last));
    last = clock;
    const hull = boat?.vx == null ? null : boat;
    if (cut) { motion.reset(); guest.drop = null; for (const a of actors) a.sway.reset(); }
    const felt = motion.step(dt,hull);
    for (const m of stage) stagePose(m, crash, state.P2, phase, boat);
    const top = state.NPC.clip.startsWith('NPC.grip') ? Number(state.NPC.clip.at(-1)) : 0;
    const station = state.NPC.anchor?.pose ?? (top === 5 ? 1 : top);
    const grip = station === 3 && (top === 5 || state.NPC.caughtRim) ? 5 : station;
    // The clip library has no weather of its own.
    const wind = boat?.wind ?? (top === 5 && !state.NPC.anchor ? [0,18] : [0,0]);
    const gale = airPush(hull,wind).push;
    const world = { dt, cut, boat: hull, wind, felt };
    const knee = top && grip === 3;
    const gameplay=boat?.game && !(crash>0);
    const cranking=gameplay && ['P2.stall','P2.dead','P2.ready','P2.pull','P2.weakPull','P2.restart'].includes(state.P2.clip);
    // Stay facing the motor between pulls, including a missed stroke or
    // a released button. Only a running motor sends the driver forward.
    driver.turn = !gameplay ? 0 : cut || driver.turn==null ? Number(cranking)
      : clampUnit(driver.turn+dt*(cranking ? 1/.58 : -1/.64));
    for (const actor of actors) {
      actor.pilot = Boolean(boat?.pilot);
      const s = state[actor.role];
      const { clip, time, blend } = s;
      const rowing=actor===rower && gameplay, starter=actor===driver && (cranking || driver.turn>0);
      const launched = crash >= .23 && actor.role !== 'NPC';
      const base = launched ? frame(clips[actor.role === 'P1' ? 'P1.impact' : 'P2.panic'], .23)
        : starter ? frame(clips['P2.idle'],clock)
        : rowing && !['P1.impact','P1.startle','P1.replace','P1.stranded'].includes(clip) ? frame(clips['P1.idle'],clock)
        // Beside the rim one body pose serves every pull. The face still follows the clip.
        : clip === 'P1.reverse' ? frame(clips['P1.row'],Math.max(0,.4-time))
        : frame(clips[actor.role === 'NPC' && top && rimStations[grip] ? 'NPC.grip'+(grip === 2 ? 2 : 1) : clip], time);
      const face = launched ? base : frame(clips[clip], time);
      actor.began = false;
      const masks = {};
      let key = (starter ? 'P2.starter' : clip) + (actor.role === 'P2' && knee ? '+knee' : '');
      if (!launched) for (const layer of s.overlays ?? []) {
        if (starter && layer.mask==='arms') continue;
        masks[layer.mask] = frame(clips[layer.clip], layer.time);
        key += '+' + layer.clip;
      }
      if (cut || key !== actor.key) {
        actor.fade = cut || !actor.key ? 0 : (key.includes('+knee') || actor.key.includes('+knee') ? .3 : blend);
        if (rowing || (starter && actor.cranking)) actor.fade=0;
        else if (starter && !cut) actor.fade=.16;
        actor.cranking=starter;
        if (actor.role==='P1') {
          if (cut) actor.recoverUntil=0;
          else if (actor.key==='P1.push' && (clip==='P1.brace' || clip==='P1.lower')) {
            actor.fade=.16;
            actor.recoverUntil=clock+actor.fade;
          }
        }
        const interrupted=actor.key==='NPC.climb' && rimStations[grip] && top;
        actor.hold = (actor.key?.startsWith('NPC.grip') || interrupted) && grip === actor.anchor && !cut;
        actor.transfer = !cut && actor.role==='NPC' && actor.anchor===3 && grip===5;
        actor.at = clock;
        if (actor.role==='NPC' && actor.fade && rimStations[grip]) {
          if (top && !actor.hold && actor.key!=='NPC.climb' && time < .1) {
            actor.fade=grip===2 ? .84 : .48;
            actor.at-=time;
          }
          if (clip==='NPC.climb' && grip===2 && actor.hold) actor.fade=.08;
        }
        actor.key = key;
        if (cut) actor.anchor = null;
        actor.release = null;
        if (actor.anchor && (clip === 'NPC.fall' || clip === 'NPC.quit')) {
          const rim = actor.rim;
          const at=joint(actor,'Hips'), side=rim?.sign ?? -1;
          // An interrupted reach can still be inside. Clear the rail first,
          // then use the pendulum velocity only for an actual release.
          const outside=rim && at[1]*side >= Math.abs(rimPoint(at[0],side).point[1])+.35;
          // From P2's shin the tiller is directly outboard. Keep the same
          // horizontal speed but leave diagonally towards the open bow.
          const kick=actor.anchor===3 ? [-1.6,side*1.68,2.8] : [.3,side*2.3,2.8];
          actor.release = { at, side,
            yaw: rim?.angle ?? (actor.pilot ? -81 : -23)*rad,
            velocity: outside ? add(actor.force.velocity,mul(rim.out,.6)) : kick };
          actor.fade = .3;
        }
        if (actor.role === 'NPC' && !top && s.state === 'sit') actor.anchor = null;
        actor.drop = null;
        actor.began = true;
        actor.grabbed = actor.grab ?? 0;
        if (actor.fade) {
          for (const tr of actor.tracks) tr.from.set(tr.value);
          // The sway is added after the fade, so take it out of the starting pose.
          if (actor.lean) leanBody(actor,[actor.lean.x,actor.lean.y],true);
        }
      }
      const k = actor.fade ? windowEase(clock, actor.at, actor.at + actor.fade) : 1;
      for (const { name, layer, value, pivot } of actor.tracks) {
        sample(value, masks[layer] ?? (name.startsWith('Head|') ? face : base), name, pivot, actor.hands);
        if (name === 'prop|Dây mẫu' || (stage.length && name === 'prop|Ghế mẫu') || name==='prop|Mép mạn mẫu') value.fill(0,7);
        if (s.stain && clip !== 'NPC.splash' && /\|(Lấm lem|Bùn bắn)/.test(name)) {
          sample(value, base, name.split('|')[0], pivot, actor.hands);
        }
      }
      if (masks.arms) mountArms(actor, masks.arms);
      if (actor.role === 'P2') {
        const holds = Number(!!actor.parts.get('prop|Tay ga mẫu').value[7]);
        actor.grab = actor.grabbed+(holds-actor.grabbed)*k;
      }
      // The face clip selects the expression, but the body supplies the
      // head transform (in particular when a row is played in reverse).
      const head = actor.parts.get('Head').value;
      for (const { name, value } of actor.tracks)
        if (name.startsWith('Head|') && (value[7] || (actor.role==='NPC' && name==='Head|Nón & kính')))
          value.set(head);
      let shin, draw;
      if (actor.role === 'NPC') {
        if (top) actor.anchor = grip;
        shin = positionGuest(actor, s, grip || 1, top, driver, crash, world);
      } else {
        seated(actor,starter ? { clip:'P2.idle' } : s,knee,crash);
        if (starter) draw=starterBody(actor,s,driver.turn,knee);
      }
      if (k < 1) {
        blendPose(actor,k, shin && actor.hold, actor.transfer && kneeTargets(driver));
        if (shin && actor.hold) {
          moveActor(actor, sub(shin.R, joint(actor, 'Hand.R|Nắm.R')));
        }
      }
      if (actor.drop || (actor.role==='NPC' && top && k<1 && !actor.hold && !actor.transfer))
        clearChest(actor);
      const loose = actor.role === 'NPC' && (top || /climb|fall|quit/.test(clip));
      const sway = actor.sway.step(dt,felt,gale);
      actor.loose = cut ? Number(!!loose) : clampUnit((actor.loose ?? 0)+(loose ? 6 : -3)*dt);
      actor.lean = null;
      if (!(crash > 0) && actor.loose < 1) {
        // Palms resting on the bench stay there while the shoulders move.
        const planted = actor.role !== 'NPC' || loose ? [] : ['L','R'].map(side => actor.hands[side].find(h => h.value[7]))
          .map(h => [h,transform(h.value,h.pivot)]).filter(([,p]) => p[2] < 1.25);
        // The paddler reaches over the working side with his whole trunk.
        const reach = actor.role === 'P1' && !rowing ? strokeWeight(s) : 0;
        leanBody(actor,[sway[0]*(1-actor.loose)-.04*reach,sway[1]*(1-actor.loose)+.27*reach]);
        for (const [h,p] of planted) {
          const upper=actor.parts.get('Arm.'+h.name[5]), lower=actor.parts.get('Forearm.'+h.name[5]);
          reachTarget(upper,lower,h,withinReach(upper,lower,h,p));
        }
      }
      if (actor.role==='NPC') followWrist(actor);
      if (starter) starterHands(actor,draw,driver.turn);
      if (launched) for (const part of actor.tracks) {
        if (part.name.startsWith('prop|')) part.value.fill(0, 7);
      }
    }
    rower.recovering=clock<rower.recoverUntil && ['P1.brace','P1.lower','P1.break'].includes(state.P1.clip);
    const contact=gameplay ? gamePaddle(rower,state.P1,clock,cut) : paddleStroke(rower,state.P1,boat);
    if (crash >= .23) {
      // The released oar lands on the water and then drifts past the bow.
      const oar=rower.parts.get('prop|Chèo mẫu').value;
      const time=crash-.23, k=windowEase(time,0,.61);
      const center=lerp([-3.95,.11,2.74],[-1.72,3.07+.27*time,.04+.04*Math.sin(6*time)],k);
      center[2]+=.4*Math.sin(Math.PI*k);
      const axis=unit(lerp([.38,-.74,.46],[1,.21,.016*Math.cos(4*time)],k));
      oar.set(identity);
      beam(oar,center,add(center,axis));
    }
    fittings(pieces,driver,guest,state.P2,crash,gameplay);
    return contact;
  };
}

const vertex = `#version 300 es
layout(location=0) in vec3 p;
layout(location=1) in vec3 n;
layout(location=2) in vec3 rgb;
layout(location=3) in vec4 drop;
uniform vec3 translation;
uniform vec4 rotation;
uniform vec3 scale;
uniform vec2 span;
uniform vec4 view;
uniform float pan;
uniform float rise;
uniform bool shadowPass;
uniform bool spray;
uniform float pixels;
out vec3 normal;
out vec3 albedo;
out vec3 world;
out vec3 lightCoord;
vec3 turn(vec3 v) {
  return v + 2.0*cross(rotation.xyz, cross(rotation.xyz, v) + rotation.w*v);
}
void main() {
  world = spray ? drop.xyz : turn(p*scale/5000.0) + translation;
  gl_PointSize = spray ? max(1.0, drop.w*pixels) : 1.0;
  normal = turn(n/scale);
  albedo = rgb;
  vec3 light = vec3((world.x + 0.54*world.z) / 7.7, (world.y + 0.62*world.z - 1.0) / 4.0, (2.0-world.z)/4.5);
  lightCoord = light*0.5+0.5;
  if (shadowPass) {
    gl_Position = vec4(light, 1.0);
  } else {
    vec2 xy = mat2(view.x, view.y, -view.y, view.x)*world.xy;
    vec2 yz = mat2(view.z, view.w, -view.w, view.z)*vec2(xy.y, world.z-1.82);
    gl_Position = vec4(2.0*vec2(xy.x+pan, yz.y+rise)/span, yz.x*0.06, 1.0);
  }
}`;

const fragment = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 world;
in vec3 normal;
in vec3 albedo;
in vec3 lightCoord;
uniform vec4 view;
uniform sampler2DShadow shadow;
uniform bool shadowPass;
uniform bool spray;
uniform int surface;
out vec4 color;
float occlusion(float slope) {
  float lit = 0.0;
  vec2 d = vec2(0.0006, 0.0013);
  vec3 uv = lightCoord - vec3(0, 0, .00085 + .0021*slope);
  for(int y=-1;y<=1;y++)
    for(int x=-1;x<=1;x++)
      lit += texture(shadow, uv + vec3(d*vec2(x,y), 0));
  return lit/9.0;
}
void main() {
  if (shadowPass) { color=vec4(1.0); return; }
  if (surface != 2 && world.z < (surface == 1 ? -.075 : -.23)) discard;
  if (spray) {
    vec2 xy = 2.0*gl_PointCoord - 1.0;
    float r = dot(xy,xy);
    if (r > 1.0) discard;
    vec3 c = mix(vec3(.24,.76,.78), vec3(.89,1.,.99), .62-.36*xy.y);
    if (length(xy + vec2(.25,.35)) < .28 || r > .81) c = vec3(.98,1.,1.);
    color = vec4(c, 1.);
    return;
  }
  vec3 N = normalize(normal);
  vec3 V = vec3(-view.y*view.z, -view.x*view.z, view.w);
  vec3 L = normalize(vec3(-.54,-.62,1));
  float diffuse = max(0.,dot(N,L));
  float light = occlusion(1.0 - diffuse);
  float spec = pow(max(dot(normalize(L+V),N), 0.), 24.);
  float rim = pow(1.0 - max(0., dot(N,V)), 3.);
  vec3 ambient = mix(vec3(.55,.38,.31),vec3(.81,.89,.93),N.z*.5+.5);
  vec3 c = albedo*(ambient*.87 + vec3(1.08,.92,.85)*diffuse*(.14+.86*light));
  c += vec3(.075,.061,.045)*spec*light + vec3(.15,.12,.08)*rim*max(0.,N.z+.2);
  c += .05*albedo*max(0.,dot(N, vec3(1., -.5, 0.)));
  c = pow(clamp(c, 0., 1.), vec3(.47));
  if (surface == 2) c = mix(c,vec3(.15,.72,.75),.52*smoothstep(.07,.36,-world.z));
  color = vec4(c, 1.0);
}`;

function shaderProgram(gl) {
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  return program;
}

function upload(gl, data) {
  for (const m of data.meshes) {
    m.vao = gl.createVertexArray();
    gl.bindVertexArray(m.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(data.bytes, m.vertices, 12*m.count), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(data.bytes, m.indices, m.indexCount), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 3, gl.SHORT, false, 12, 0);
    gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 6);
    gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, true, 12, 9);
    for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
  }
  gl.bindVertexArray(null);
}

function splashes(gl) {
  // Contact at the bow, split, three splashes and three small resurfacing wakes.
  // Positions in boat space keep the droplets aligned while orbiting.
  const bursts = [[0, -5.96, -0.15, 25], [0.12, 0, -0.5, 32],
    [0.59, -0.6, -1.8, 24], [0.87, -4.1, -2.8, 22], [0.99, 1.88, -2.8, 22],
    [1.66, -0.53, -2.9, 10], [2.38, -4.3, -3.1, 10], [2.5, 1.85, -3.1, 10]];
  const coords = new Float32Array(4 * bursts.reduce((sum, b) => sum + b[3], 0));
  const vao = gl.createVertexArray(), points = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, points);
  gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(3);
  return t => {
    let i = 0;
    for (const [start, x, y, count] of bursts) {
      const dt = t - start;
      if (dt < 0 || dt > 1.22) continue;
      for (let j = 0; j < count; j++) {
        const a = j * 2.4;
        const v = (3.1 + (j % 7)*0.44) * (count < 16 ? 0.53 : 1);
        const z = dt * (v - 5.3 * dt);
        if (z <= 0) continue;
        const r = 0.2 + dt * (1.05 + 0.23*(j%5));
        coords[i++] = x + Math.cos(a)*r;
        coords[i++] = y + Math.sin(a)*r;
        coords[i++] = z;
        coords[i++] = (0.12 + 0.04*(j%4)) * Math.min(1, z*3);
      }
    }
    if (!i) return;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, points);
    gl.bufferData(gl.ARRAY_BUFFER, coords, gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.POINTS, 0, i/4);
  };
}

// Reserve room for the guest's hands at water level when looking down.
// Framing follows camera pitch even when orbiting a paused animation.
export function viewWidth(aspect, yaw, pitch, bow, fall, crash) {
  const tilt = Math.abs(Math.sin(pitch));
  const clearance = Math.abs(Math.sin(yaw)) * tilt;
  const height = Math.max(5.25 + 12.5 * clearance, 4.5 + 8 * tilt * fall);
  const width = crash == null ? Math.max(15.96 + .94*smooth(bow), height * aspect)
    : Math.max(19.1, (6.5 + 12*clearance) * aspect, height * aspect);
  return width * (1 + .11 * windowEase(Math.abs(pitch),.24,.42));
}

export function riverView(aspect, yaw, pitch, bow, fall, crash) {
  const side = Math.abs(Math.cos(yaw)), forward = Math.abs(Math.sin(yaw));
  const tilt = Math.abs(Math.sin(pitch)), up = Math.cos(pitch);
  const radius = crash == null ? 7.08 + 1.23*bow + .9*windowEase(tilt,.82,.99) : 9.45;
  const clear = crash == null ? 1.9 + 1.4*bow + 1.8*fall : 4.25;
  const height = Math.max(6.1,2*(radius*forward*tilt + clear*side*tilt + 1.82*up)+.47);
  const width = Math.max(8.4,height*aspect,2*(Math.max(7.98,radius)*side+clear*forward));
  return { width, rise: .97*up*tilt };
}

// Inspection shots in the clip library only. Drag still orbits the two fists.
export function gripView(aspect, station, yaw, pitch) {
  const stern=station===2;
  const [x,y,z]=stern ? [4.92,-1.23,1.18] : [.2475,-1.57,1.04];
  yaw+=stern ? -.215 : -Math.PI/2+.18;
  const angle=stern ? 40*rad : .5;
  pitch=pitch<.97 ? .28+(angle-.28)*(pitch-.28)/.69 : angle+(1.45-angle)*(pitch-.97)/.48;
  const c=Math.cos(yaw), s=Math.sin(yaw);
  return { yaw,pitch, width:Math.max(4.18,3.65*aspect),
    pan:s*y-c*x, rise:(1.82-z)*Math.cos(pitch)-(s*x+c*y)*Math.sin(pitch) };
}

export function renderer(canvas, model, water) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!gl) throw new Error('Cần trình duyệt hỗ trợ WebGL 2 để xem mô hình.');
  const program = shaderProgram(gl);
  gl.useProgram(program);
  const u = name => gl.getUniformLocation(program, name);
  const translation = u('translation'), rotation = u('rotation'), scale = u('scale');
  const span = u('span'), view = u('view'), shadowPass = u('shadowPass');
  const surface = u('surface'), rise = u('rise'), pan = u('pan');
  const spray = u('spray'), pixels = u('pixels');
  const pose = animator(model);
  upload(gl, model);
  const splash = splashes(gl);
  let framing = 0, falling = 0, lastClock = 0;
  gl.enable(gl.DEPTH_TEST);
  const depth = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, depth);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 1024);
  const param = (name, setting) => gl.texParameteri(gl.TEXTURE_2D, name, setting);
  param(gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  param(gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  param(gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  param(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  param(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const map = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, map);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
    throw new Error('Thiết bị không tạo được bản đồ bóng.');

  function draw() {
    let previous = -1;
    for (const m of model.meshes) {
      const a = m.pose;
      if (!a[7]) continue;
      const kind = m.track === 'shaft' || m.track === 'screw' ? 2 :
        m.track === 'bow' || m.track === 'stern' ? 1 : 0;
      if (kind !== previous) { gl.uniform1i(surface, kind); previous = kind; }
      gl.uniform3fv(translation, a, 0, 3);
      gl.uniform4fv(rotation, a, 3, 4);
      gl.uniform3fv(scale, a, 7, 3);
      gl.bindVertexArray(m.vao);
      gl.drawElements(gl.TRIANGLES, m.indexCount, gl.UNSIGNED_SHORT, 0);
    }
  }
  return (state, clock, yaw, pitch, cut = false, crash = null, follow = false, boat = {}) => {
    const dpr = Math.min(1.6, Math.max(1.15, window.devicePixelRatio));
    const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (w < 1 || h < 1) return;
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
    }
    pose(state, clock, cut, crash, boat);
    const inspection=follow && !state.NPC.anchor && /^NPC\.grip[12]$/.test(state.NPC.clip)
      ? gripView(w/h,Number(state.NPC.clip.at(-1)),yaw,pitch) : null;
    if (inspection) ({yaw,pitch}=inspection);
    gl.uniform4f(view, Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch));
    // A body in the wind needs more room than one hanging against the hull.
    const hangingAtBow = state.NPC.clip === 'NPC.grip5';
    const amount = Math.min(1, Math.max(0, clock - lastClock) * 5);
    lastClock = clock;
    framing = cut ? Number(hangingAtBow) : hangingAtBow ? Math.min(1, framing + amount) : Math.max(0, framing - amount);
    const fallingNow = ['NPC.fall','NPC.quit'].includes(state.NPC.clip);
    falling = cut ? Number(fallingNow) : fallingNow ? Math.min(1, falling + amount) : Math.max(0, falling - amount);
    const viewCrash = boat.rock ? crash ?? -1 : crash;
    const camera = inspection ?? (follow ? riverView(w/h,yaw,pitch,smooth(framing),smooth(falling),viewCrash)
      : {width:viewWidth(w/h,yaw,pitch,framing,smooth(falling),viewCrash),rise:0});
    const { width } = camera;
    if (follow && water) water(w,h,camera,yaw,pitch,clock,state,boat,crash);
    gl.uniform1f(pan, camera.pan ?? 0);
    gl.uniform1f(rise, camera.rise);
    gl.uniform2f(span, width, width * h / w);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, map);
    gl.viewport(0, 0, 2048, 1024);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1i(shadowPass, 1);
    draw();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, depth);
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1i(shadowPass, 0);
    draw();
    if (crash > 0) {
      gl.uniform1i(spray, 1);
      gl.uniform1f(pixels, w / width);
      splash(crash);
      gl.uniform1i(spray, 0);
    }
  };
}
