import { createTrio } from './actions.mjs';

/**
 * Tab 3, 1–8, 13–14 and 16. Fixed-step horizontal motion for a straight
 * training reach. SI units. World x follows the river, positive y is left.
 * Vertical bob, rig movement and camera shake have no path into this solver.
 */
export const DT = 1 / 60;
const { abs, max, min, sin, cos, sign, hypot } = Math;
const radians = Math.PI / 180;
const clamp = (x, lo, hi) => min(hi, max(lo, x));
const body = (x, y, a) => [x * cos(a) + y * sin(a), y * cos(a) - x * sin(a)];
const world = (x, y, a) => body(x, y, -a);

export const PADDLE_FORWARD = 230;
export const PADDLE_SIDE = 560;
export const PADDLE_REVERSE = 330;
export const PADDLE_SWEEP = 45;
// Effective lever arm of the rowing sweep, separate from the bow brace.
export const PADDLE_ARM = 1.75;

// Flow past the submerged leg steers even while coasting. Prop wash and
// ambient flow share one surface. Use the stronger pressure, never add both.
export function rudderLoad(u, depth, thrust) {
  return max(0, depth * min(520, 130 * max(0, u) ** 2) - thrust);
}

export const paddleForward = angle => PADDLE_FORWARD * max(0, 1 - abs(angle) / 90);

export function drive(engine, u) {
  const { state, throttle: g, depth, angle } = engine;
  const running = !['dead', 'pulling', 'restart'].includes(state);
  const thrust = running ? 2500 * g * g * depth * max(0, 1 - u / 12) : 0;
  const delta = angle * radians / 2;
  // Visual rotor phase is slowed down to avoid aliasing at 30 fps.
  const spin = running ? 2 * Math.PI * (.42 + 3.18 * g) : 0;
  const load = rudderLoad(u, depth, thrust), lateral = (thrust + load) * sin(delta);
  return { thrust, spin, fx: thrust * cos(delta) - load * sin(delta) ** 2,
    fy: -lateral, moment: 2.4 * lateral };
}

export function stroke(p, normal = null) {
  let x = 0, y = 0, moment = 0;
  if (p.strokeWindow) {
    for (const slice of p.strokeWindow) {
      const part = stroke(slice,normal);
      x += part.x * slice.weight;
      y += part.y * slice.weight;
      moment += part.moment * slice.weight;
    }
  } else if (p.clip === 'P1.push' && normal) {
    [x, y] = normal.map(z => z * 900);
    moment = 2.2 * y;
  } else if (['P1.row', 'P1.paddle', 'P1.reverse'].includes(p.clip)) {
    const force = p.clip === 'P1.paddle' ? .25 : 1;
    if (abs(p.angle) > 120) x = -PADDLE_REVERSE * force;
    else {
      const side = clamp(p.angle / PADDLE_SWEEP, -1, 1);
      x = paddleForward(p.angle) * force;
      y = PADDLE_SIDE * force * side;
      moment = PADDLE_ARM * y;
    }
  }
  return { x, y, moment };
}

export function heating(g, depth) {
  const dry = depth < .5;
  return 14 * g * g * (dry ? 2 : 1) - (g < .2 ? 12 : dry ? 3 : 5);
}

// Swept oriented rectangle against a circular rock. Level events and visual
// geometry are independent. A contact can add at most one crack per group.
function contact(x,y,yaw,rock) {
  const [u,v] = body(rock.x-x, rock.y-y, yaw);
  const a = clamp(u,-2.75,2.75), b = clamp(v,-.55,.55);
  const d = hypot(a-u,b-v);
  if (d >= rock.radius || d < 1e-9) return null;
  const [nx,ny] = world((a-u)/d,(b-v)/d,yaw);
  const [rx,ry] = world(a,b,yaw);
  return { nx, ny, rx, ry, depth:rock.radius-d, bow:hypot(a-2.75,b) };
}

export function createBoat(config = {}) {
  const current = config.current ?? [0,0];
  const seat = config.seat ?? [0,0];
  const paddleForce = config.paddleForce ?? stroke;
  const engineForce = config.engineForce ?? drive;
  let s, ring, index, lead, sinceHit, groupMax, cracked;
  function reset(initial={}) {
    const {vx=0,vy=0,yaw=0,omega=0,x=0,y=0}=initial;
    const [u,v]=body(vx-current[0],vy-current[1],yaw);
    s={ x,y,vx,vy,yaw,omega,u,v,phase:0,thrust:0,cracks:0,speed:hypot(vx,vy),
      delta:[0,0],shock:0,hit:null,torque:0,gripSpeed:min(hypot(vx,vy),hypot(u,v)),heat:0 };
    const [rx,ry]=world(...seat,yaw);
    ring=Array(15).fill([vx-omega*ry,vy+omega*rx]);
    index=lead=groupMax=0;
    cracked=false;
    sinceHit=Infinity;
    return s;
  }
  function step(dt, state, environment={}) {
    if (dt===0) return s;
    if (abs(dt-DT)>1e-9) throw RangeError('boat.step expects exactly 1/60 s');
    const {P1:p,P2:e,NPC:g}=state;
    const flow = environment.current ?? current;
    const [u,v]=body(s.vx-flow[0],s.vy-flow[1],s.yaw);
    const m=engineForce(e,u);
    const o=paddleForce(p,environment.supportNormal);
    const hanging=g.state==='grip';
    const dragX=45*u*abs(u)*(hanging ? 1.15 : 1);
    const dragY=350*v*abs(v)+150*v;
    const turnDrag=s.omega*(900*abs(s.omega)+300+400*abs(u));
    // Pose 4 uses y to place the hands. Its load stays centered at the bow,
    // including while the guest swings out in NPC.grip5.
    const gripMoment=hanging && g.anchor?.pose!==4 ? 150*sign(g.anchor?.y ?? 0) : 0;
    const moment=m.moment+o.moment-turnDrag+gripMoment;
    const [ax,ay]=world((m.fx+o.x-dragX)/630,(m.fy+o.y-dragY)/990,s.yaw);
    let vx=s.vx+dt*ax, vy=s.vy+dt*ay;
    const omega=s.omega+dt*moment/2000;
    const yaw=s.yaw+dt*omega;
    let x=s.x+dt*vx, y=s.y+dt*vy;
    const [sx,sy]=world(...seat,yaw);
    const dvx=vx-omega*sy-ring[index][0], dvy=vy+omega*sx-ring[index][1];
    let shock=hypot(dvx,dvy);
    let delta=body(dvx,dvy,yaw);
    let hit=null, cracks=s.cracks;
    lead=p.state==='brace' && p.clip==='P1.brace' ? p.time : 0;
    sinceHit+=dt;
    for (const rock of environment.rocks ?? []) {
      const segments=max(1,Math.ceil((hypot(x-s.x,y-s.y)+2.81*abs(yaw-s.yaw))/min(.05,rock.radius)));
      for (let j=1;j<=segments;j++) {
        const f=j/segments;
        const c=contact(s.x+(x-s.x)*f,s.y+(y-s.y)*f,s.yaw+(yaw-s.yaw)*f,rock);
        if (!c) continue;
        const {nx,ny,rx,ry}=c;
        const speed=max(0,-((vx-omega*ry)*nx+(vy+omega*rx)*ny));
        const penetration=max(c.depth, c.depth-(1-f)*((x-s.x)*nx+(y-s.y)*ny));
        x+=nx*(penetration+1e-7);
        y+=ny*(penetration+1e-7);
        vx+=1.2*speed*nx;
        vy+=1.2*speed*ny;
        if (sinceHit>.25+1e-9) { groupMax=0; cracked=false; }
        const blocked=lead>=.1-1e-9 && c.bow<=2.2;
        const effective=max(0,speed-(blocked ? 2 : 0));
        if (speed>1e-6 && (effective>groupMax+1e-8 || sinceHit>.25+1e-9)) {
          if (effective>=1.5 && !cracked) { cracks++; cracked=true; }
          if (1.2*effective>shock) {
            shock=1.2*effective;
            delta=body(shock*nx,shock*ny,yaw);
          }
          hit={ speed,effective,blocked,normal:[nx,ny],stall:effective>=2,
            broken:blocked && speed>=2.5, hull:effective>=3.5 || cracks>=3 };
          groupMax=effective;
        }
        sinceHit=0;
        ring.fill([vx-omega*sy,vy+omega*sx]);
        break;
      }
    }
    ring[index]=[vx-omega*sy,vy+omega*sx];
    index=(index+1)%15;
    const [u1,v1]=body(vx-flow[0],vy-flow[1],yaw);
    const heat=clamp(s.heat+dt*heating(e.throttle,e.depth),0,100);
    s={x,y,vx,vy,omega,yaw,u:u1,v:v1,phase:s.phase+dt*m.spin,thrust:m.thrust,
      driveMoment:m.moment,paddleX:o.x,paddleY:o.y,torque:moment,heat,delta,shock,hit,
      speed:hypot(vx,vy),gripSpeed:min(hypot(u1,v1),hypot(vx,vy)),cracks,
      lateral:(m.fy+o.y-dragY)/990, forceInputSpeed:u };
    return s;
  }
  reset();
  return {reset,step,get state(){return s;}};
}

// Reproducible inputs for the browser and both film cameras.
export const cases = [
  { name:'Chạy thử máy', seconds:13 },
  { name:'Không chống', seconds:6.5, rock:5 },
  { name:'Chống kịp', seconds:6.5, rock:5, brace:true },
  { name:'Va tốc độ cao', seconds:7.5, rock:12.8 },
];

// Both the live obstacle course and recordings advance through this same tick.
export function stepCourse({boat,crew,controls,rock,tick,hit=null,result=null}) {
  const {speed,gripSpeed,lateral,heat}=boat.state;
  const engine=hit?.hull ? {heat} : {...controls.engine,heat};
  if (heat>=100 && !hit) engine.sputter=['C1'];
  const s=crew.step(DT,{...controls,engine,speed,gripSpeed,passenger:{acceleration:lateral}});
  // After the failure tick the only motion is a presentation of the
  // outcome. Disconnect the prop and do not score new game contacts.
  const post=result ? {...s,P1:{...s.P1,clip:'P1.idle',strokeWindow:[]},P2:{...s.P2,state:'dead'}} : s;
  const b=boat.step(DT,post,{rocks:rock && !result ? [rock] : []});
  // Keep the first contact on the readout unless a later collision breaks
  // the hull, including the third distinct crack accumulated while driving.
  if (b.hit && (!hit || (b.hit.hull && !hit.hull))) {
    hit={...b.hit,tick,shock:b.shock};
    if (hit.hull) result='F2';
  }
  const enginePost={right:engine.right,angle:engine.angle,panic:!!b.hit};
  if (b.hit?.stall) enginePost.sputter=['C3'];
  const paddle={...controls.paddle,impact:!!b.hit,blockedHit:b.hit?.blocked?b.hit.speed:0};
  const state=crew.step(0,{paddle,engine:enginePost,passenger:{delta:b.delta,peak:b.hit?b.shock:0},
    speed:b.speed,gripSpeed:b.gripSpeed});
  if (!result) result=state.NPC.terminal;
  return {...state,tick,boat:b,hit,result,rock,gas:!!engine.right};
}

export function trial(scene, { paddleForce, engineForce } = {}) {
  const boat = createBoat({ paddleForce, engineForce });
  const crew = createTrio({level:4});
  const rock = scene.rock ? { x:scene.rock,y:0,radius:.55 } : null;
  const frames = [], ticks = [];
  let hit=null, result=null;
  for (let tick=0;tick<scene.seconds*60;tick++) {
    const t=tick*DT;
    const controls=rock ? {
      paddle:{right:scene.brace && t>1.71 && !hit},
      engine:{toggle:tick===8 || (scene.brace && hit && tick===hit.tick+1), right:!hit && t>=.2},
    } : {
      paddle:{left:[64,112,160,416,462,567].includes(tick),angle:tick===567 ? 150 : PADDLE_SWEEP},
      engine:{toggle:[36,240,337].includes(tick),right:t>=1 && t<6.25,
              angle:t>=1.6 && t<2.16 ? -40 : t>=2.16 && t<2.94 ? 40 : t>=2.94 && t<3.93 ? -40 : t>=6.56 && t<7.33 ? -25 : 0},
    };
    const row=stepCourse({boat,crew,controls,rock,tick,hit,result});
    hit=row.hit; result=row.result;
    ticks.push(row);
    if (tick%2===0) frames.push(row);
  }
  return {name:scene.name,seconds:scene.seconds,hit,result,frames,ticks};
}
