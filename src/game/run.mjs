/**
 * Một lượt chơi trên một màn: nối vật lý, hai vai, khách và luật thắng thua.
 * Máy chủ là nơi duy nhất chạy tệp này khi chơi mạng. Không dùng ngẫu nhiên.
 *
 *   const run = createRun({ level: 1, seed, start: null });
 *   run.step({ P1: {left, right, angle}, P2: {left, right, pulls} });
 */
import { createTrio } from '../characters/actions.mjs';
import { createRiver, findLevel, clamp, VORTEX, PIPE, BUFFALO, GATE } from './river.mjs';
import { createHull, touch, DT } from './hull.mjs';

export { DT };
const { abs, min, max, sin, cos, hypot, floor, sign, PI } = Math;
const ORDER = ['F7', 'F2', 'F1', 'F4', 'F5', 'F3', 'F8'];
const FRESH = { anger: 10, ducksKilled: 0, cracks: 0, clock: 0, gates: {}, rested: [], section: 0, fails: 0, heat: 0 };
const DUCK = { radius: .15, trigger: 4, react: .4, flee: 1.2, kill: 1 };

export function createRun({ level: id = 1, seed = 20261223, start = null, reducedMotion = false } = {}) {
  const level = typeof id === 'object' ? id : findLevel(id, seed);
  if (!level) throw new RangeError('Không có màn ' + id);
  const river = createRiver(level), saved = { ...structuredClone(FRESH), ...structuredClone(start ?? {}) };
  const origin = level.sections[saved.section];
  const hull = createHull(river, { s: origin.start + 15, n: 0, cracks: saved.cracks, heat: start ? 30 : saved.heat });
  // Màn 3 mở đầu bằng máy tắt. Sau khi hồi sinh thì máy đã chạy sẵn (B-51).
  const crew = createTrio({ level: level.id === 3 && start ? 4 : level.id, reducedMotion });
  let trio = crew.snapshot();

  let tick = 0, anger = start ? min(saved.anger, 70) : saved.anger, clock = saved.clock, result = null, record = null, stars = 0;
  let ducksKilled = saved.ducksKilled, checkpoint = start ? { ...saved, anger } : saved;
  const gates = { ...saved.gates }, rested = [...saved.rested], sources = {};
  let lastBad = -Infinity, lastSource = null, fast = 0, scolded = false, late = false;
  let trap = 0, trapOut = 0, inVortex = null, rested2 = 0, moored = 0, zone = river.zoneAt(hull.state.s), leftHanging = false;
  let sandHard = 0, sandSoft = false, prop = 0, wind = 0, windDir = 1, rain = 0, peak = 0, peakDone = false;
  const trail = [], soiled = new Set(), dwell = new Map(), seen = new Set(), brush = new Map(), herd = new Map();
  const prev = { left: false, pulls: null, weakPulls: null };
  const flocks = river.flocks.map(f => ({ ...f, alarmed: false, ducks: f.ducks.map(d => ({ ...d, n0: d.n, state: 'swim', at: 0, vx: 0, vy: 0, dir: 0, ...river.place(d.s, d.n) })) }));
  let events = [], heat0 = 0;
  const say = (type, data) => events.push({ type, ...data });
  const once = (key, type, data) => { if (!seen.has(key)) { seen.add(key); say(type, data); } };

  function upset(amount, source, cap = 100) {
    if (anger >= cap) return;
    const next = min(cap, anger + amount);
    sources[source] = (sources[source] ?? 0) + next - anger;
    anger = next; lastSource = source;
    if (source !== 'overdue') lastBad = tick;
  }
  const save = section => {
    checkpoint = { section, anger, ducksKilled, cracks: hull.state.cracks, clock, gates: { ...gates }, rested: [...rested], fails: saved.fails };
  };

  function ducks(t, b) {
    const fx = cos(b.yaw), fy = sin(b.yaw), bow = [b.x + 2.75 * fx, b.y + 2.75 * fy], water = [b.vx - b.current[0], b.vy - b.current[1]];
    let scared = false;
    for (const f of flocks) {
      if (b.s < f.s - 40 || b.s > f.end + 40) continue;
      for (const d of f.ducks) {
        if (d.state === 'dead') continue;
        if (d.state === 'swim') {
          d.n = d.n0 + .4 * sin(.75 * t + d.phase);
          Object.assign(d, river.place(d.s, d.n));
          if (hypot(d.x - bow[0], d.y - bow[1]) <= DUCK.trigger) {
            d.state = 'alert'; d.at = t + DUCK.react; scared = true;
            const side = (d.y - b.y) * fx - (d.x - b.x) * fy;
            d.dir = side < 0 ? -1 : 1;
          }
        } else if (d.state === 'alert' && t >= d.at - 1e-9) {
          d.state = 'flee'; d.at = t; d.vx = -fy * d.dir * DUCK.flee; d.vy = fx * d.dir * DUCK.flee;
        } else if (d.state === 'flee') {
          const q = river.project(d.x + d.vx * DT, d.y + d.vy * DT, d.s);
          if (abs(q.n) < river.half(q.s) - .3) { d.x += d.vx * DT; d.y += d.vy * DT; }
          if (t > d.at + 2.4) { d.state = 'swim'; d.s = q.s; d.n0 = q.n - .4 * sin(.75 * t + d.phase); }
        }
        const k = touch(b.x, b.y, b.yaw, { x: d.x, y: d.y, radius: DUCK.radius });
        if (!k) continue;
        if (-(water[0] * k.nx + water[1] * k.ny) >= DUCK.kill) {
          d.state = 'dead'; ducksKilled++;
          upset(15, 'duck'); say('duckDead', { x: d.x, y: d.y, count: ducksKilled, flock: f.id });
        } else {                            // chạm nhẹ: vịt bị đẩy dạt ra
          d.x -= k.nx * k.depth; d.y -= k.ny * k.depth;
          const q = river.project(d.x, d.y, d.s);
          d.s = q.s; d.n0 = q.n - .4 * sin(.75 * t + d.phase);
        }
      }
      if (scared && !f.alarmed) { f.alarmed = true; say('duckScare', { flock: f.id }); }
    }
  }

  function weather(b) {
    const w = river.winds.find(f => b.s >= f.s && b.s <= f.end), r = river.rains.find(f => b.s >= f.s && b.s <= f.end);
    if (w) { windDir = w.params.direction === 'left' ? 1 : -1; once(w.id, 'windStart', { side: w.params.direction }); }
    if (r) once(r.id, 'rainStart');
    wind = clamp(wind + (w ? DT : -DT) * (w ? w.params.forceN : 135) / 3, 0, w ? w.params.forceN : 135);
    rain = clamp(rain + (r ? DT : -DT) / 3, 0, 1);
  }

  function crossGates(from, b) {
    for (const g of river.gates) {
      if (b.hit?.kind === 'gate' && b.hit.id === g.id && gates[g.id] !== 'bypass') { if (gates[g.id] !== 'touched') say('gateTouched', { id: g.id }); gates[g.id] = 'touched'; }
      for (const row of [0, 1]) {
        const line = g.s + row * GATE.spacing;
        if (!(from < line && b.s >= line)) continue;
        const inside = abs(b.n) <= river.half(line);
        if (!inside) { if (gates[g.id] !== 'bypass') say('gateBypass', { id: g.id }); gates[g.id] = 'bypass'; }
        else if (row === 0) gates[g.id] ??= 'half';
        else if (gates[g.id] === 'half') { gates[g.id] = 'clean'; say('gateClean', { id: g.id }); }
        else gates[g.id] ??= 'bypass';
      }
    }
  }

  function stations(b) {
    const next = river.zoneAt(b.s), hanging = ['grip', 'climb'].includes(trio.NPC.state);
    if (next !== zone) {
      if (zone?.kind === 'rest' && b.s > zone.end) {
        if (hanging && !leftHanging) { upset(40, 'leave'); say('stationLeave', { hanging: true }); leftHanging = true; } else say('stationLeave', { hanging: false });
      }
      zone = next; moored = 0; leftHanging = false;
      if (zone && zone.kind !== 'start') {
        say('stationEnter', { kind: zone.kind });
        const i = level.sections.indexOf(zone);
        if (zone.kind === 'rest' && i > checkpoint.section) save(i);
      }
    }
    moored = zone && b.speed <= 1 ? moored + DT : 0;
    if (zone?.kind === 'rest' && moored >= 2 - 1e-9) {
      const i = level.sections.indexOf(zone);
      if (!rested.includes(i)) {
        rested.push(i); hull.state.cracks = 0; anger = min(anger, max(10, anger - 25));
        say('stationRest'); save(i);
      } else if (hull.state.cracks) { hull.state.cracks = 0; save(i); }
    }
  }

  function mood(b, docked) {
    const over = b.gripSpeed > 4.5;
    fast = over ? fast + DT : 0;
    if (fast >= 3 && !scolded) { scolded = true; say('overspeed'); }
    if (!over) scolded = false;
    if (fast >= 5) upset(4 * DT, 'speed');
    const deadline = level.id >= 3 ? level.deadline : Infinity;
    if (clock > deadline && !docked) {
      if (!late) { late = true; say('overdue'); }
      upset(2 * DT, 'overdue', 90);
    } else if (!docked && !over && tick - lastBad > 300 && anger > 10) anger = max(10, anger - DT);
  }

  function whirl(b) {
    let r = Infinity, id = null;
    for (const w of river.whirls) { const d = hypot(b.x - w.x, b.y - w.y); if (d < r) { r = d; id = w.id; } }
    if (r < VORTEX.pull && inVortex !== id) { inVortex = id; say('vortexEnter', { id }); }
    if (r >= VORTEX.pull && inVortex) { say('vortexLeave', { id: inVortex }); inVortex = null; }
    if (r < VORTEX.trap) { trap += DT; trapOut = 0; } else if (trap && (trapOut += DT) >= 1 - 1e-9) trap = 0;
    return r;
  }

  const beside = { moved: false, x: 0, y: 0 };
  function aground(b) {
    sandHard = b.sand >= 13 && b.speed < .5 ? sandHard + DT : 0;
    if (b.sand < 7) { trail.length = 0; sandSoft = false; beside.moved = false; return false; }
    if (!beside.moved) { say('sandWarn', { points: b.sand }); beside.moved = true; }
    trail.push([b.x, b.y]);
    const from = ticks => trail.length > ticks ? trail[trail.length - 1 - ticks] : null;
    const a = from(180), z = from(600);
    sandSoft = !!a && hypot(b.x - a[0], b.y - a[1]) < .5;
    if (trail.length > 700) trail.splice(0, 60);
    return !!z && hypot(b.x - z[0], b.y - z[1]) < .5;
  }

  function nearMiss(b, t) {
    for (const o of river.near(b.s, t, 7)) {
      if (!o.radius) continue;
      const u = (o.x - b.x) * cos(b.yaw) + (o.y - b.y) * sin(b.yaw), v = (o.y - b.y) * cos(b.yaw) - (o.x - b.x) * sin(b.yaw);
      const gap = hypot(max(0, abs(u) - 2.75), max(0, abs(v) - .55)) - o.radius, best = brush.get(o.id) ?? Infinity;
      if (gap < best) brush.set(o.id, gap);
      else if (best < .5 && gap > best + .4 && b.speed > 2 && !seen.has('near' + o.id)) { seen.add('near' + o.id); if (!seen.has('hit' + o.id)) say('near', { kind: o.kind }); }
    }
  }

  function step({ P1 = {}, P2 = {} } = {}) {
    events = [];
    if (result) return state();
    heat0 = hull.state.heat;
    const before = trio, b0 = hull.state, from = b0.s, t = tick * DT;
    const docked = zone?.kind === 'finish' && b0.speed <= 1, dock = zone?.kind === 'start' ? undefined : zone?.kind;
    const toggle = !!P2.left && !prev.left, pull = P2.pulls != null && prev.pulls != null && P2.pulls > prev.pulls ? true
      : P2.weakPulls != null && prev.weakPulls != null && P2.weakPulls > prev.weakPulls ? false : undefined;
    prev.left = !!P2.left; prev.pulls = P2.pulls ?? prev.pulls; prev.weakPulls = P2.weakPulls ?? prev.weakPulls;

    // Trâu không trồi lên khi đang có xuồng ngay trên lưng.
    for (const q of river.buffaloes) {
      if (abs(q.s - from) > 45) continue;
      const ph = river.buffaloPhase(q, t), turn = floor((t + q.phase) / BUFFALO.period);
      const stage = ph >= BUFFALO.bubbles ? 'bubbles' : 'up', was = herd.get(q.id);
      herd.set(q.id, stage);
      if (!was || was === stage) continue;
      if (stage === 'up') { if (touch(b0.x, b0.y, b0.yaw, { ...q, radius: q.radius + .15 })) river.held.set(q.id, turn); else say('buffaloRise', { id: q.id, stage: 'up' }); }
      else say('buffaloRise', { id: q.id, stage: 'bubbles' });
    }

    weather(b0);
    const rAngle = b0.river + PI / 2, gust = [cos(rAngle) * windDir * wind, sin(rAngle) * windDir * wind];
    const angle1 = clamp(+P1.angle || 0, -180, 180);
    const wantsPush = P1.right && (P1.left || trio.P1.state === 'push');
    const prop1 = wantsPush ? hull.support(trio.P1.state === 'push' ? trio.P1.angle : angle1, t) : null;
    const paddle = { left: !!P1.left, right: !!P1.right, angle: angle1, support: !!prop1, stranded: b0.sand >= 7 };
    // P1 giữ toàn quyền lái. Chân vịt luôn đẩy dọc thân, góc chuột của P2 không có tác dụng.
    const engine = { right: !!P2.right, angle: 0, heat: b0.heat, inVortex: !!inVortex };
    const first = { ...engine, toggle, sputter: [] };
    if (pull !== undefined) first.pull = pull;
    if (b0.heat >= 100 - 1e-9) first.sputter.push('C1');
    if (prop >= .5 - 1e-9) { first.sputter.push('C2'); prop = 0; }
    const live = { speed: b0.speed, gripSpeed: b0.gripSpeed, dock };
    trio = crew.step(DT, { paddle, engine: first, ...live, passenger: { acceleration: b0.lateral, gust: wind > 60 } });
    if (trio.P1.clip === 'P1.push' && before.P1.clip !== 'P1.push' && prop1) say('push', { kind: prop1.kind, angle: trio.P1.angle });

    const b = hull.step(trio, { t, wind: gust, normal: prop1?.normal });
    tick++; if (!docked) clock += DT;   // B-79: giờ hẹn dừng khi đã đỗ ở bến đến
    prop = b.propStuck && trio.P2.depth > .5 && trio.P2.throttle > .3 ? prop + DT : 0;

    // Đỉnh sốc không phải cú va: báo một lần khi S bắt đầu giảm (B-241).
    let top = 0;
    if (b.hit) { top = b.shock; peakDone = true; }
    else if (b.shock >= .6) { if (!peakDone && b.shock < peak - 1e-6) { top = peak; peakDone = true; } peak = max(peak, b.shock); }
    else { peak = 0; peakDone = false; }

    if (b.hit) {
      seen.add('hit' + b.hit.id);
      say('hit', { ...b.hit, normal: undefined });
      if (b.hit.crack) { upset(10, 'crack'); say('crack', { count: b.cracks }); }
    }
    let dirty = false;
    for (const p of river.pipes) {
      if (hypot(b.x - p.x, b.y - p.y) >= PIPE.dirty) { dwell.delete(p.id); continue; }
      const d = (dwell.get(p.id) ?? 0) + DT; dwell.set(p.id, d);
      if (d >= .5 - 1e-9 && !soiled.has(p.id)) {
        soiled.add(p.id); dirty = true;
        const hanging = trio.NPC.state === 'grip'; upset(hanging ? 40 : 25, 'dirty'); say('dirty', { hanging });
      }
    }
    ducks(tick * DT, b);
    crossGates(from, b);
    stations(b);
    const r = whirl(b), stranded = aground(b);
    mood(b, docked);
    nearMiss(b, tick * DT);
    for (const f of river.rapids) if (from < f.s && b.s >= f.s) once(f.id, 'rapidEnter');
    for (const f of river.boosts) if (from < f.s && b.s >= f.s) once(f.id, 'boostEnter');

    const post = { ...engine, panic: !!b.hit, heat: b.heat };
    if (b.hit?.stall) post.sputter = ['C3'];
    const spent = trio.P1.strokeWindow;
    trio = crew.step(0, { paddle: { ...paddle, impact: !!b.hit, blockedHit: b.hit?.blocked ? b.hit.speed : 0 }, engine: post, dock: zone?.kind === 'start' ? undefined : zone?.kind,
      speed: b.speed, gripSpeed: b.gripSpeed,
      passenger: { delta: b.delta, peak: top, dirty, anger, overdueOnly: lastSource === 'overdue' && anger <= 90, acceleration: b.lateral, gust: wind > 60 } });
    trio.P1.strokeWindow = spent;
    if (trio.P2.heat !== b.heat && trio.P2.state !== 'dead') b.heat = trio.P2.heat;   // cứu C1 đưa nhiệt về 85
    changes(before, trio);

    // Bốn điều kiện thắng xét sau khi đã xét thua (B-50).
    const codes = [];
    if (r < VORTEX.core) codes.push('F7');
    if (b.hit?.hull) codes.push('F2');
    if (trio.NPC.terminal === 'F1') codes.push('F1');
    if (ducksKilled >= 3) codes.push('F4');
    if (sandHard >= 1 - 1e-9 || stranded) codes.push('F5');
    if (trap >= 8 - 1e-9) codes.push('F3');
    if (anger >= 100) codes.push('F8');
    codes.sort((p, q) => ORDER.indexOf(p) - ORDER.indexOf(q));
    if (codes.length) {
      result = codes[0];
      record = { code: result, also: codes.slice(1), tick, s: b.s, speed: b.speed, hit: b.hit?.speed ?? 0, shock: b.shock, grip: trio.NPC.grip, anger, radius: r,
        sand: b.sand / 21, ducks: ducksKilled, cracks: b.cracks, throttle: trio.P2.throttle, sources: { ...sources },
        P1: { brace: !!P1.right, angle: angle1 }, P2: { gas: !!P2.right, throttle: trio.P2.throttle } };
      say('fail', record);
    } else if (zone?.kind === 'finish') {
      rested2 = b.speed <= 1 && !['grip', 'climb'].includes(trio.NPC.state) ? rested2 + DT : 0;
      if (moored >= 2 - 1e-9 && rested2 > 0) {
        result = 'win';
        const clean = level.id <= 1 || river.gates.every(g => gates[g.id] === 'clean');
        const punctual = level.id < 3 || clock + 10 * saved.fails <= level.deadline;
        stars = !(clean && punctual) ? 1 : saved.fails || anger > 40 || ducksKilled ? 2 : 3;
        say('win', { stars, clean, punctual, anger, ducks: ducksKilled, fails: saved.fails, clock });
      }
    }
    return state();
  }

  function changes(a, z) {
    const e = a.P2.state, f = z.P2.state;
    if (z.P1.state === 'broken' && a.P1.state !== 'broken') say('paddleBreak');
    if (a.P1.state === 'broken' && z.P1.state !== 'broken') say('paddleNew');
    if (f === 'sputter' && e !== 'sputter') say('sputter', { causes: [...z.P2.causes] });
    if (e === 'sputter' && f !== 'sputter') { if (['dead', 'pulling', 'restart'].includes(f)) say('stall', { causes: [...a.P2.causes] }); else { say('rescued'); if (z.P2.weak) say('weak'); } }
    if (z.P2.pulls > a.P2.pulls) say('pull', { count: z.P2.pulls });
    if (f === 'restart' && e !== 'restart') { say('pull', { count: 4 }); say('restart'); }
    const g = a.NPC.state, h = z.NPC.state;
    if (h !== g) {
      if (h === 'grip' && g !== 'climb') say('gripStart', { pose: z.NPC.anchor?.pose });
      if (h === 'climb') say('climbStart');
      if (g === 'climb' && h === 'sit') say('climbDone');
      if (h === 'sway') say('sway');
    }
    if (z.NPC.mood !== a.NPC.mood) say('mood', { from: a.NPC.mood, to: z.NPC.mood });
  }

  /** Còn bao lâu nữa máy lọc xọc, để thoại và nhạc im trước. Không đoán được thì null. */
  function sputterIn() {
    if (!['running', 'hot'].includes(trio.P2.state)) return null;
    const rise = hull.state.heat - heat0;
    const c1 = rise > 1e-9 ? (100 - hull.state.heat) * DT / rise : Infinity, c2 = prop > 0 ? .5 - prop : Infinity, soon = min(c1, c2);
    return soon < 5 ? max(0, soon) : null;
  }

  function state() {
    const b = hull.state;
    return { tick, x: b.x, y: b.y, yaw: b.yaw, vx: b.vx, vy: b.vy, omega: b.omega, u: b.u, v: b.v, s: b.s, n: b.n, bearing: b.river, speed: b.speed, water: b.water, gripSpeed: b.gripSpeed,
      cracks: b.cracks, spin: b.spin, thrust: b.thrust, lateral: b.lateral, shock: b.shock, paddleBroken: trio.P1.state === 'broken', trio, heat: b.heat, anger, sources, ducksKilled,
      sand: { points: b.sand, warn: sandSoft, hard: sandHard }, vortex: { id: inVortex, trap }, wind: wind * windDir, rain,
      sputterIn: sputterIn(), section: checkpoint.section, zone: zone?.kind ?? null, moored, station: rested.length, gates, flocks, clock, fails: saved.fails, deadline: level.id >= 3 ? level.deadline : null, late, result, record, stars, checkpoint };
  }
  return { level, river, hull, seed: level.seed, step, get state() { return state(); }, get events() { return events; } };
}
