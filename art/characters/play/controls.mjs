import { createTrio } from '../../../src/characters/actions.mjs';
import { createBoat, DT, cases, trial, stepCourse } from '../../../src/characters/physics.mjs';
export { cases };

export const cast = { P1: 'Điều hướng', NPC: 'Anh Khoa', P2: 'Điều tốc' };
export const titles = {
  P1: {
    idle: 'Ngắm hướng', row: 'Chèo tới', reverse: 'Chèo ngược', raise: 'Giơ chèo',
    brace: 'Chống chèo', lower: 'Hạ chèo', push: 'Đẩy xuồng', miss: 'Khua hụt',
    break: 'Rắc! Gãy chèo', broken: 'Còn mỗi cán', paddle: 'Quạt bằng tay',
    replace: 'Nhận chèo mới', impact: 'Va mạnh', stranded: 'Mắc cạn', startle: 'Giật mình',
  },
  NPC: {
    sit: 'Ngồi chơi', sway: 'Chao đảo', splash: 'Dính bùn', grip1: 'Bám mạn',
    grip2: 'Bám đuôi', grip3: 'Ôm chân', grip4: 'Bám mạn gần mũi', grip5: 'Bị hất bay',
    climb: 'Leo lên xuồng', fall: 'Rơi tõm!', mood1: 'Thảnh thơi', mood2: 'Bồn chồn',
    mood3: 'Khó chịu', mood4: 'Bực mình', mood5: 'Sắp bỏ đi', quit: 'Bỏ chuyến!',
  },
  P2: {
    idle: 'Chờ xuất bến', dip: 'Dìm chân vịt', lift: 'Nhấc chân vịt', drive: 'Giữ lái',
    throttle: 'Tăng ga', ease: 'Giảm ga', steerL: 'Lái trái', steerR: 'Lái phải',
    hot: 'Máy nóng', sputter: 'Máy lọc xọc', stall: 'Máy tắt phụt', dead: 'Chết máy',
    ready: 'Nắm dây giật', pull: 'Giật dây', weakPull: 'Giật hụt', restart: 'Máy nổ lại!',
    tuck: 'Co chân', panic: 'Hoảng hốt',
  },
};

export const keys = {
  P1: { a: 'Chèo', s: 'Ngược', d: 'Đẩy', f: 'Gãy chèo', q: 'Giữ chống' },
  NPC: { z: 'Chao', x: 'Bám mạn', g: 'Gió giật', c: 'Vào trạm', v: 'Giận', b: 'Dính bùn' },
  P2: { j: 'Dìm', k: 'Tăng ga', l: 'Tắt máy', i: 'Giật dây', o: 'Giật hụt' },
};

export const handling = { arrowleft:'Rẽ trái', n:'Khoa rơi', arrowright:'Rẽ phải' };

// Rises over a..b, holds, then eases out over c..d. Frames at 60 Hz.
const ramp = (f, a, b) => { const x = Math.max(0,Math.min(1,(f-a)/(b-a))); return x*x*(3-2*x); };
const bump = (f, a, b, c, d) => ramp(f,a,b)*(1-ramp(f,c,d));
/** One squall, in m/s: arrives fast, throbs, then dies away. */
const GUST = 200;
const squall = f => bump(f,0,34,140,GUST)*(21+3*Math.sin(f*.13)+1.5*Math.sin(f*.31));

// Presets send game inputs and events at 60 Hz. Clip selection stays in createTrio.
export const takes = [
  {
    name: 'Xuất bến', seconds: 7, icon: 'boat',
    input: f => ({
      paddle: { left: (f >= 42 && f < 145) || f === 202, angle: f === 202 ? 160 : 15 },
      passenger: { delta: f >= 72 && f < 133 ? [0.4, -0.7] : undefined },
      engine: { toggle: f === 23 || f === 333, right: f >= 38 && f < 165,
        angle: f >= 171 && f < 222 ? 40 : f >= 222 && f < 279 ? -40 : 0 },
    }),
  },
  {
    name: 'Gãy chèo', seconds: 8.5, icon: 'oar',
    input: f => ({
      paddle: { right: f >= 12 && f < 140, left: f === 36 || f === 111 || (f >= 184 && f < 276),
        support: f >= 90, blockedHit: f === 139 ? 2.65 : 0 },
      passenger: { delta: f === 139 ? [0.2, -1.5] : undefined },
      engine: { panic: f === 139 },
      dock: f >= 284 ? 'rest' : undefined,
    }),
  },
  {
    name: 'Cứu máy', seconds: 8, icon: 'engine',
    input: f => ({
      engine: { toggle: f === 8, heat: f === 26 ? 81 : undefined,
        sputter: f === 75 ? ['C3'] : undefined,
        right: (f >= 26 && f < 100) || (f >= 180 && f < 338) || f >= 372,
        pull: f === 194 ? false : [224, 251, 282, 311].includes(f) || undefined },
      paddle: { impact: f === 75, left: f === 392 || f === 433 },
      passenger: { delta: f === 75 ? [-1.5, 0.3] : undefined },
      dock: f >= 128 && f < 311 ? 'finish' : undefined,
    }),
  },
  {
    name: 'Bám đuôi', seconds: 6, icon: 'tail',
    input: f => ({
      paddle: { right: f > 14 && f < 86 },
      passenger: { delta: f === 44 ? [2.25, 0] : undefined },
      engine: { toggle: f === 4, right: f > 19 && f < 60 },
      dock: f >= 154 ? 'rest' : undefined,
    }),
  },
  {
    name: 'Ôm chân', seconds: 7, icon: 'heart',
    input: f => ({
      paddle: { stranded: f >= 41 && f <= 102 },
      passenger: { delta: f === 44 ? [1.5, 0] : undefined },
      engine: { toggle: f === 5 },
      dock: f >= 191 ? 'rest' : undefined,
    }),
  },
  {
    // A hard left turn throws him over the outer rim. The wind then blows
    // across the river the same way: two gusts with a lull between them.
    name: 'Bay ngang', seconds: 8, icon: 'wind',
    wind: f => [0, -(4 + 15*bump(f,48,84,150,190) + 22*bump(f,232,290,340,420)
      + 5*bump(f,313,332,335,357))],
    input: f => ({
      paddle: { startle: f === 332 },
      engine: { right: f >= 10 && f < 190, toggle: f === 6, panic: f === 332,
        angle: f >= 50 && f < 170 ? 40 : 0 },
      // The scripted shock coincides with the final gust. Wind alone cannot cause F1.
      passenger: { delta: f === 60 ? [0, 1.6] : undefined, peak: f === 332 ? 3.1 : undefined,
        gust: (f >= 60 && f < 165) || (f >= 240 && f < 332) },
    }),
  },
  {
    name: 'Giận rồi!', seconds: 8.5, icon: 'angry',
    input: f => ({
      passenger: { dirty: f === 69, anger: f < 69 ? 14 : f < 187 ? 35 : f < 249 ? 55 :
        f < 319 ? 72 : f < 395 ? 95 : 100 },
      paddle: { startle: f === 70 || f === 317, left: f === 18 || f === 225 },
      engine: { panic: f === 249 || f === 395 },
    }),
  },
  {
    name: 'Va đá · F2', seconds: 6.5, icon: 'crack', hit: 90,
    // This shot starts with forward motion. The 60 Hz solver also verifies
    // the logged F2 contact at frame 90. The split remains theatrical.
    // The two forward strokes now contribute thrust. Preserve the filmed
    // time and speed of impact by shortening the approach.
    launch: { vx:4.502625 }, rock: { x:9.041, y:0, radius:.56 },
    input: f => ({
      engine: { toggle: f === 2, right: f >= 20 && f < 90, panic: f === 90 },
      paddle: { left: f === 18 || f === 58, impact: f === 90, startle: f === 127 },
      passenger: { delta: f === 90 ? [-3.8, 0] : undefined },
    }),
  },
];

export function director(clips, reducedMotion = false) {
  const trio = createTrio({ level: 4, reducedMotion });
  const vessel = createBoat();
  const environment = { supportNormal:[-1,0] };
  const replays = [];
  let sample, obstacle;
  let boat = vessel.reset();
  let state = trio.reset();
  let frame = 0, mode = 'demo', scene = 0, solo, length;
  const held = new Set();
  let gust = null, swing = 0;
  let dockUntil = 0, breakAt = -1, pushUntil = 0, gasUntil = 0;
  function set(next, id = 0) {
    frame = 0;
    mode = next;
    held.clear();
    gust = null;
    swing = 0;
    dockUntil = pushUntil = gasUntil = 0;
    breakAt = -1;
    state = trio.reset();
    boat = vessel.reset();
    sample = null;
    obstacle = next==='manual' && [5,12.8].includes(id) ? {x:id,y:0,radius:.55} : null;
    if (next === 'demo') {
      scene = id;
      if (takes[scene].launch) boat = vessel.reset(takes[scene].launch);
      length = Math.round(takes[id].seconds * 60);
      state = trio.step(0, takes[scene].input(0));
    } else if (next === 'trial') {
      scene = id;
      replays[id] ??= trial(cases[id]).ticks;
      length = replays[id].length;
      seek(0);
    } else if (next === 'solo') {
      solo = id;
      length = Math.round(clips[id].duration * 60);
      preview();
    } else length = Infinity;
  }

  function seek(index) {
    if (mode !== 'trial') return;
    frame = Math.max(0,Math.min(length-1,Math.round(index)));
    read(replays[scene][frame]);
  }
  function read(row) {
    sample = row;
    const { P1,P2,NPC } = sample;
    state = { P1,P2,NPC };
    boat = sample.boat;
  }

  function preview() {
    const role = solo.split('.')[0];
    const t = frame / 60;
    for (const item of Object.values(state)) item.time = t;
    state[role].clip = solo;
    // The library plays a single clip in isolation. Reflect its authored
    // drive position even when its normal input sequence is absent.
    const p = state.P2;
    if (role === 'P2') {
      const q = Math.min(1,t/.25);
      p.depth = solo === 'P2.dip' ? q : solo === 'P2.lift' ? 1-q : Number(solo !== 'P2.idle');
      p.throttle = solo === 'P2.throttle' ? Math.min(1,t/2) :
        solo === 'P2.ease' ? Math.max(0,1-t/5) : 0;
      p.angle = (solo === 'P2.steerL' ? 1 : solo === 'P2.steerR' ? -1 : 0)*Math.min(40,90*t);
      if (['P2.dead','P2.stall'].includes(solo)) p.state = 'dead';
      if (['P2.ready','P2.pull','P2.weakPull'].includes(solo)) p.state = 'pulling';
    }
    if (solo === 'NPC.grip3' && t < 1) state.P2.clip = 'P2.tuck';
    else if (solo === 'NPC.grip3') state.P2.clip = 'P2.drive';
  }

  // Throw him over the rim on that side: 1 is starboard, -1 is port.
  const shove = side => { dockUntil = 0; return [0,1.6*side]; };
  function manual(action = '') {
    const paddle = {
      left: held.has('a') || held.has('s') || action === 'd',
      angle: held.has('s') ? 155 : 20,
      right: held.has('q') || frame < pushUntil || frame <= breakAt,
      support: held.has('q') || frame < pushUntil,
    };
    if (frame === breakAt) {
      paddle.blockedHit = 2.8;
      breakAt = -1;
    }
    const passenger = {};
    if (action === 'n') {
      passenger.delta = [-3.8,0];
      passenger.peak = 3.8;
    }
    if (action === 'b') passenger.dirty = true;
    if (action === 'z') passenger.delta = [0.2, 0.91];
    const seated = ['sit','sway'].includes(state.NPC.state);
    const outward = Math.sign(boat.lateral ?? 0) || 1;
    if (action === 'x' && seated) passenger.delta = shove(outward);
    else if (action === 'g' || action === 'x') {
      // The squall blows him off whichever rim he is on, or over the lee rim.
      const side = seated ? outward : state.NPC.anchor?.y > 0 ? -1 : 1;
      const a = boat.yaw;
      gust = { from: frame, blow: [side*Math.sin(a),-side*Math.cos(a)] };
    } else if (seated && !action && Math.abs(swing) > .35) {
      passenger.delta = shove(outward);
      swing = 0;
    }
    if (gust) {
      const age = frame - gust.from;
      // Give the player time to see the wind build before the passenger slips.
      if (seated && !passenger.delta && age === 18) {
        const [x,y] = gust.blow;
        passenger.delta = shove(Math.sign(x*Math.sin(boat.yaw)-y*Math.cos(boat.yaw)) || outward);
      }
      passenger.gust = age < 160;
    }
    if (action === 'v') passenger.anger = [25, 50, 70, 90, 100].find(v => v > state.NPC.anger);
    const engine = {
      right: held.has('k') || frame < gasUntil || held.has('i') || held.has('o'),
      angle: 40 * (Number(held.has('arrowleft'))-Number(held.has('arrowright'))),
      toggle: action === 'j',
      sputter: action === 'l' ? ['C3'] : undefined,
      pull: action === 'o' ? false : action === 'i' || undefined,
    };
    return { paddle, engine, passenger, dock: frame < dockUntil ? 'rest' : undefined,
      speed: boat.speed, gripSpeed: boat.gripSpeed };
  }

  function key(code, down) {
    if (mode !== 'manual') set('manual');
    if (obstacle && ['x','g','c','z','v','b','n','f','d'].includes(code)) return;
    if (down) {
      if (held.has(code)) return;
      if (state.NPC.terminal) set('manual',obstacle?.x);
      held.add(code);
      if (code === 'c') dockUntil = frame + 253;
      if (code === 'f') breakAt = frame + 14;
      if (code === 'd') pushUntil = frame + 39;
      if (code === 'k') gasUntil = frame + 43;
    } else held.delete(code);
    state = trio.step(0,manual(down ? code : ''));
  }

  function tick() {
    if (mode === 'solo') {
      frame = (frame + 1) % (length + (clips[solo].loop ? 0 : 21));
      preview();
      boat = vessel.step(DT,state,environment);
    } else if (mode === 'trial') {
      if (frame+1 < length) seek(frame+1);
      else set('trial',(scene+1)%cases.length);
    } else if (mode === 'demo') {
      const sample = takes[scene].input(frame);
      state = trio.step(DT, sample);
      const rock = takes[scene].rock;
      if (!rock) boat = vessel.step(DT,state,environment);
      else if (!boat.hit?.hull) {
        const motion = vessel.step(DT,state,{rocks:[rock]});
        boat = {...motion,rock};
      }
      if (++frame >= length) set('demo', (scene + 1) % takes.length);
    } else if (obstacle) {
      const controls=manual();
      read(stepCourse({boat:vessel,crew:trio,controls,rock:obstacle,tick:frame,
        hit:sample?.hit,result:sample?.result}));
      frame++;
    } else {
      const sample = manual();
      sample.engine.heat = boat.heat;
      if (boat.heat>=100 && ['running','hot'].includes(state.P2.state)) sample.engine.sputter = ['C1'];
      sample.passenger.acceleration = boat.lateral;
      // Only a sustained bend in one direction can throw a seated passenger.
      const sign = Math.sign(boat.lateral);
      swing = Math.abs(boat.lateral) > 1.35 && ['sit','sway'].includes(state.NPC.state)
        ? sign * ((sign * swing > 0 ? Math.abs(swing) : 0) + DT) : 0;
      state = trio.step(DT,sample);
      boat = vessel.step(DT,state,environment);
      frame++;
    }
  }

  set('demo');
  return {
    set, tick, key, seek, reset: () => set(mode, mode === 'solo' ? solo : mode==='manual' ? obstacle?.x : scene),
    get mode() { return mode; }, get state() { return state; }, get scene() { return scene; },
    get boat() { return boat; },
    get hit() { return sample?.hit ?? boat.hit; },
    get result() { return sample?.result ?? null; },
    get rock() { return obstacle ?? sample?.rock ?? boat.rock; },
    get course() { return obstacle?.x ?? 0; },
    get passed() { return !!obstacle && !sample?.hit && boat.x > obstacle.x+2.75+obstacle.radius; },
    /** World wind in m/s, on the same axes as the boat: x downriver, y left. */
    get wind() {
      if (mode === 'demo') return takes[scene].wind?.(frame) ?? [0,0];
      return gust && frame-gust.from < GUST ? gust.blow.map(x => x*squall(frame-gust.from)) : [0,0];
    },
    get stage() {
      const view = sample || obstacle ? {...boat,rock:obstacle ?? sample.rock,pilot:true} : boat;
      return mode === 'solo' ? view : {...view,wind:this.wind};
    },
    get crash() {
      if (mode === 'trial' || obstacle) return sample?.result === 'F2' && sample.hit?.hull ?
        (sample.tick-sample.hit.tick)*DT : null;
      if (mode !== 'demo' || !takes[scene].hit) return null;
      return (frame - takes[scene].hit) / 60;
    },
    get frame() { return frame; }, get duration() { return length; },
    get held() { return held; }, get docked() { return frame < dockUntil; },
  };
}
